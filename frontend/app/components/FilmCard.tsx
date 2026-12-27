"use client";

import Link from "next/link";
import { Bookmark, Star } from "lucide-react";
import { filmHref } from "../lib/format";
import { toggleSaved, useSaved } from "../lib/library";
import type { FilmCard as Film } from "../lib/types";
import Poster from "./Poster";
import { useToast } from "./Toast";

interface Props {
  film: Film;
  /** Why this film was recommended. */
  reason?: React.ReactNode;
  footer?: React.ReactNode;
}

export default function FilmCard({ film, reason, footer }: Props) {
  const isSaved = useSaved().some((f) => f.id === film.id);
  const toast = useToast();

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl transition-transform duration-200 group-hover:-translate-y-1">
        <Poster film={film} />
      </div>
      <h3 className="mt-3 font-sans font-semibold leading-snug">
        {/* The link covers the whole card; the buttons sit above it. */}
        <Link
          href={filmHref(film)}
          prefetch={false}
          className="line-clamp-2 after:absolute after:inset-0 after:rounded-xl group-hover:text-butter"
        >
          {film.title}
        </Link>
      </h3>
      <p className="mt-0.5 flex items-center gap-2 text-sm text-dim">
        {film.year > 0 && <span>{film.year}</span>}
        {film.rating > 0 && (
          <span className="flex items-center gap-1">
            <Star size={13} aria-hidden className="fill-butter text-butter" />
            <span className="sr-only">Rated</span>
            {film.rating.toFixed(1)}
          </span>
        )}
      </p>
      {reason && <p className="mt-1.5 text-sm leading-snug text-butter">{reason}</p>}
      {footer}
      <button
        type="button"
        aria-pressed={isSaved}
        aria-label={`Save ${film.title} to my list`}
        onClick={() => {
          toggleSaved(film);
          toast(isSaved ? "Removed from my list" : "Saved to my list");
        }}
        className={`absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full transition-colors group-hover:-translate-y-1 ${
          isSaved ? "bg-butter text-ink" : "bg-ink/80 text-cream hover:bg-ink"
        }`}
      >
        <Bookmark size={18} aria-hidden className={isSaved ? "fill-current" : ""} />
      </button>
    </article>
  );
}

export function FilmCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="skeleton aspect-[2/3] rounded-xl" />
      <div className="skeleton mt-3 h-4 w-3/4 rounded" />
      <div className="skeleton mt-2 h-3 w-1/3 rounded" />
    </div>
  );
}
