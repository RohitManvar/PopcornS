"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { MAX_PICKS } from "../lib/format";
import { addToBucket, removeFromBucket, useBucket, useRecent } from "../lib/library";
import type { FilmCard as Film, Recommendation } from "../lib/types";
import Bucket from "./Bucket";
import FilmCard, { FilmCardSkeleton } from "./FilmCard";
import FilmSearch from "./FilmSearch";
import Poster from "./Poster";
import { useToast } from "./Toast";

const PAGE = 12;

export default function ForYou({ starters }: { starters: Film[] }) {
  const bucket = useBucket();
  const recent = useRecent();
  const toast = useToast();
  const search = useRef<HTMLInputElement>(null);

  function add(film: Film) {
    if (bucket.some((f) => f.id === film.id)) return toast(`${film.title} is already in your bucket`);
    if (bucket.length >= MAX_PICKS) return toast("Your bucket is full. Remove a film to add another.");
    addToBucket(film);
  }

  return (
    <>
      <section className="shell grid items-center gap-x-8 gap-y-10 pb-12 pt-8 md:grid-cols-[1.1fr_1fr] lg:gap-x-16 lg:pb-16 lg:pt-14">
        <div>
          <h1 className="text-[clamp(2.25rem,5vw,4.25rem)] font-extrabold leading-[0.98] tracking-[-0.035em]">
            <span className="block">Fill the bucket.</span> <span className="block">Get your next film.</span>
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg text-dim">
            Add up to five films you love. We&apos;ll find ones that match, and tell you why.
          </p>
          <div className="mt-7 max-w-xl">
            <FilmSearch
              inputRef={search}
              label="Add a film you love"
              placeholder="A film you love, like Inception"
              onPick={add}
            />
          </div>
        </div>
        <Bucket films={bucket} onAdd={() => search.current?.focus()} />
      </section>

      <section className="shell" aria-labelledby="starters">
        <h2 id="starters" className="text-xl font-bold">
          {bucket.length ? "Add another" : "Or start with one of these"}
        </h2>
        <ul className="bleed-row mt-3 flex snap-x gap-3 overflow-x-auto py-1.5">
          {starters.map((film) => {
            const picked = bucket.some((f) => f.id === film.id);
            return (
              <li key={film.id} className="w-24 shrink-0 snap-start sm:w-28">
                <button
                  type="button"
                  aria-pressed={picked}
                  aria-label={film.title}
                  title={film.title}
                  onClick={() => (picked ? removeFromBucket(film.id) : add(film))}
                  className={`relative block aspect-[2/3] w-full overflow-hidden rounded-lg ${
                    picked ? "ring-3 ring-butter" : ""
                  }`}
                >
                  <Poster film={film} width={185} small eager />
                  <span
                    className={`absolute bottom-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full ${
                      picked ? "bg-butter text-ink" : "bg-ink/85"
                    }`}
                  >
                    {picked ? <Check size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {bucket.length > 0 && <Matches bucket={bucket} />}

      {recent.length > 0 && (
        <section className="shell mt-16" aria-labelledby="recent">
          <h2 id="recent" className="text-2xl font-bold">Recently viewed</h2>
          <div className="film-grid mt-5">
            {recent.slice(0, 6).map((film) => <FilmCard key={film.id} film={film} />)}
          </div>
        </section>
      )}
    </>
  );
}

const ORDERS = {
  match: { label: "Best match", compare: () => 0 },
  rating: { label: "Highest rated", compare: (a: Film, b: Film) => b.rating - a.rating },
  newest: { label: "Newest first", compare: (a: Film, b: Film) => b.year - a.year },
};

function Matches({ bucket }: { bucket: Film[] }) {
  const [genre, setGenre] = useState("");
  const [order, setOrder] = useState<keyof typeof ORDERS>("match");
  const [shown, setShown] = useState(PAGE);
  const ids = bucket.map((f) => f.id).join(",");

  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ["recommend", ids],
    queryFn: async (): Promise<Recommendation[]> => {
      const res = await fetch(`/api/recommend?ids=${ids}`);
      if (!res.ok) throw new Error("Recommendations failed");
      return (await res.json()).films;
    },
    placeholderData: keepPreviousData,
  });

  const films = data ?? [];
  const genres = [...new Set(films.flatMap((f) => f.genres))].sort();
  const activeGenre = genres.includes(genre) ? genre : ""; // the bucket may have changed
  const visible = films
    .filter((f) => !activeGenre || f.genres.includes(activeGenre))
    .sort(ORDERS[order].compare);

  return (
    <section className="shell mt-14" aria-labelledby="matches" aria-busy={!data || isPlaceholderData}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 id="matches" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your matches</h2>
        <div className="flex gap-2 max-sm:w-full">
          <select
            aria-label="Genre"
            value={activeGenre}
            onChange={(e) => {
              setGenre(e.target.value);
              setShown(PAGE);
            }}
            className="field"
          >
            <option value="">All genres</option>
            {genres.map((g) => <option key={g}>{g}</option>)}
          </select>
          <select
            aria-label="Sort"
            value={order}
            onChange={(e) => setOrder(e.target.value as keyof typeof ORDERS)}
            className="field"
          >
            {Object.entries(ORDERS).map(([key, o]) => <option key={key} value={key}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {isError ? (
        <div className="mt-6 rounded-xl bg-seat p-8">
          <p className="text-lg">We couldn&apos;t load your matches.</p>
          <button type="button" onClick={() => refetch()} className="btn btn-primary mt-4">Try again</button>
        </div>
      ) : (
        <div className={`film-grid mt-6 transition-opacity ${isPlaceholderData ? "opacity-50" : ""}`}>
          {data
            ? visible.slice(0, shown).map((film) => (
                <FilmCard
                  key={film.id}
                  film={film}
                  reason={bucket.length > 1 ? `Like ${film.because}: ${lowerFirst(film.reason)}` : film.reason}
                />
              ))
            : Array.from({ length: PAGE }, (_, i) => <FilmCardSkeleton key={i} />)}
        </div>
      )}

      {data && (
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {visible.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className="btn">
              Show more matches
            </button>
          )}
          <Link href="/browse" className="btn">Browse all films</Link>
        </div>
      )}
    </section>
  );
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
