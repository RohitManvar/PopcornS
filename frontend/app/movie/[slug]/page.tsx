import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Star } from "lucide-react";
import { cache } from "react";
import FilmCard from "../../components/FilmCard";
import Poster from "../../components/Poster";
import { getFilm, getFilmByTitle, recommend } from "../../lib/films";
import { backdropUrl, filmHref, languageLabel, posterUrl, runtimeLabel } from "../../lib/format";
import { getArtwork, getTrailer, toCard } from "../../lib/tmdb";
import Actions from "./Actions";

/** Slugs look like "27205-inception". Links from the first version were just the title. */
const findFilm = cache((slug: string) => {
  let text = slug;
  try {
    text = decodeURIComponent(slug);
  } catch {
    // A stray "%": use the slug as it came.
  }
  const byTitle = getFilmByTitle(text);
  if (byTitle) permanentRedirect(filmHref(byTitle));
  const id = /^(\d+)(?:-|$)/.exec(text)?.[1];
  return (id && getFilm(Number(id))) || notFound();
});

export async function generateMetadata({ params }: PageProps<"/movie/[slug]">): Promise<Metadata> {
  const film = findFilm((await params).slug);
  const { backdrop, poster } = await getArtwork(film.id);
  const title = film.year ? `${film.title} (${film.year})` : film.title;
  const image = backdrop ? backdropUrl(backdrop) : poster ? posterUrl(poster, 500) : "/logo.png";
  return {
    title,
    description: film.overview,
    alternates: { canonical: filmHref(film) },
    openGraph: { title, description: film.overview, type: "video.movie", images: [image] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function MoviePage({ params }: PageProps<"/movie/[slug]">) {
  const film = findFilm((await params).slug);
  const [{ backdrop, poster }, trailer, matches] = await Promise.all([
    getArtwork(film.id),
    getTrailer(film.id),
    Promise.all(
      recommend([film.id], 12).map(async (m) => ({ card: await toCard(m.film), reason: m.reason }))
    ),
  ]);
  const { id, title, year, rating, genres } = film;
  const card = { id, title, year, rating, genres, poster };

  return (
    <>
      <div className="relative isolate">
        {backdrop && (
          <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[min(38rem,90vh)] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={backdropUrl(backdrop)} alt="" className="h-full w-full object-cover object-top" />
            <div className="absolute inset-0 bg-ink/65" />
            <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-ink to-transparent" />
          </div>
        )}
        <div className="shell grid gap-8 pt-8 sm:pt-14 md:grid-cols-[minmax(13rem,19rem)_1fr] md:gap-12">
          <div className="relative aspect-[2/3] w-44 self-start overflow-hidden rounded-2xl shadow-2xl shadow-black/60 md:w-full">
            <Poster film={card} width={500} eager />
          </div>
          <div className="md:pt-4">
            <h1 className="text-[clamp(2.25rem,5.5vw,4.25rem)] font-extrabold leading-none tracking-[-0.03em]">
              {title}
            </h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">
              {rating > 0 && (
                <span className="flex items-center gap-1.5">
                  <Star size={18} aria-hidden className="fill-butter text-butter" />
                  <strong>{rating.toFixed(1)}</strong>
                  <span className="text-base text-dim">
                    from {film.votes.toLocaleString("en")} TMDB {film.votes === 1 ? "user" : "users"}
                  </span>
                </span>
              )}
              {year > 0 && <span>{year}</span>}
              {film.runtime && <span>{runtimeLabel(film.runtime)}</span>}
              <span>{languageLabel(film.language)}</span>
            </p>
            {genres.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {genres.map((g) => (
                  <li key={g}>
                    <Link
                      href={`/browse?genre=${encodeURIComponent(g)}`}
                      className="inline-flex min-h-10 items-center rounded-full bg-seat px-4 text-[0.9375rem] font-medium hover:bg-seat-high"
                    >
                      {g}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 max-w-[65ch] text-lg leading-relaxed">{film.overview}</p>
            <dl className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
              {film.director && (
                <>
                  <dt className="text-dim">Director</dt>
                  <dd><People names={[film.director]} /></dd>
                </>
              )}
              {film.cast.length > 0 && (
                <>
                  <dt className="text-dim">Cast</dt>
                  <dd><People names={film.cast} /></dd>
                </>
              )}
            </dl>
            <Actions film={card} trailer={trailer} />
          </div>
        </div>
      </div>

      {matches.length > 0 && (
        <section className="shell mt-20" aria-labelledby="similar">
          <h2 id="similar" className="text-3xl font-extrabold tracking-tight">If you liked {title}</h2>
          <div className="film-grid mt-6">
            {matches.map((m) => <FilmCard key={m.card.id} film={m.card} reason={m.reason} />)}
          </div>
        </section>
      )}
    </>
  );
}

function People({ names }: { names: string[] }) {
  return names.map((name, i) => (
    <span key={name}>
      {i > 0 && ", "}
      <Link
        href={`/browse?person=${encodeURIComponent(name)}`}
        prefetch={false}
        className="font-medium underline decoration-line decoration-2 underline-offset-4 hover:decoration-butter"
      >
        {name}
      </Link>
    </span>
  ));
}
