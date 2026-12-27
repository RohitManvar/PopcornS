import type { Metadata } from "next";
import Link from "next/link";
import { Shuffle } from "lucide-react";
import FilmCard from "../components/FilmCard";
import { browseFilms, facets, parseFilters, SORTS } from "../lib/films";
import { languageLabel } from "../lib/format";
import { toCards } from "../lib/tmdb";
import Filters from "./Filters";

const PAGE_SIZE = 24;

export const metadata: Metadata = {
  title: "Browse films",
  description: "Filter 4,800 films by genre, decade, language and rating.",
};

export default async function Browse({ searchParams }: PageProps<"/browse">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const all = browseFilms(filters);
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.page)) || 1));
  const films = await toCards(all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));

  const query = new URLSearchParams(
    Object.entries(filters).flatMap(([k, v]) => (v && v !== "popular" ? [[k, String(v)]] : []))
  );
  const pageHref = (n: number) => {
    const q = new URLSearchParams(query);
    if (n > 1) q.set("page", String(n));
    return `/browse?${q}`;
  };

  return (
    <div className="shell pt-8 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          {filters.person ? `Films with ${filters.person}` : filters.genre ? `${filters.genre} films` : "Browse films"}
        </h1>
        {all.length > 0 && (
          // A plain link: this route redirects somewhere new every time.
          <a href={`/surprise?${query}`} className="btn">
            <Shuffle size={18} aria-hidden /> Surprise me
          </a>
        )}
      </div>

      <Filters
        filters={filters}
        genres={facets.genres}
        decades={facets.decades}
        languages={facets.languages.map((code) => ({ code, label: languageLabel(code) }))}
        sorts={Object.entries(SORTS)}
      />

      <p role="status" className="mt-6 text-dim">
        {all.length.toLocaleString("en")} {all.length === 1 ? "film" : "films"}
      </p>

      {films.length ? (
        <div className="film-grid mt-4">
          {films.map((film) => <FilmCard key={film.id} film={film} />)}
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-seat p-8 sm:p-12">
          <h2 className="text-2xl font-bold">Nothing matches all of that</h2>
          <p className="mt-2 text-dim">Try a lower rating or another decade.</p>
          <Link href="/browse" className="btn btn-primary mt-5">Clear filters</Link>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-4">
          {page > 1 && <Link href={pageHref(page - 1)} className="btn">Previous</Link>}
          <span className="text-dim">Page {page} of {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)} className="btn">Next</Link>}
        </nav>
      )}
    </div>
  );
}
