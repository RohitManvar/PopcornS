"use client";

import { Plus, X } from "lucide-react";
import { MAX_PICKS } from "../lib/format";
import { clearBucket, removeFromBucket } from "../lib/library";
import type { FilmCard } from "../lib/types";
import Poster from "./Poster";

/** The picked favourites, standing in a popcorn bucket. */
export default function Bucket({ films, onAdd }: { films: FilmCard[]; onAdd: () => void }) {
  return (
    <section aria-label="Your bucket" className="mx-auto w-full max-w-md">
      <ul className="flex justify-center px-[3%]">
        {Array.from({ length: MAX_PICKS }, (_, i) => {
          const film = films[i];
          const offset = i - (MAX_PICKS - 1) / 2;
          const style = { "--tilt": `${offset * 5}deg`, "--drop": `${Math.abs(offset) * 0.4}rem` };
          return (
            <li
              key={film?.id ?? `empty-${i}`}
              style={style as React.CSSProperties}
              className="bucket-slot relative -mx-[1.5%] aspect-[2/3] w-[23%]"
            >
              {film ? (
                <button
                  type="button"
                  onClick={() => removeFromBucket(film.id)}
                  aria-label={`Remove ${film.title}`}
                  title={film.title}
                  className="bucket-pop relative block h-full w-full overflow-hidden rounded-lg shadow-lg shadow-black/50"
                >
                  <Poster film={film} width={185} small eager />
                  <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/85">
                    <X size={14} aria-hidden />
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onAdd}
                  tabIndex={i === films.length ? 0 : -1}
                  aria-label="Add a film"
                  className="grid h-full w-full place-items-start justify-center rounded-lg border-2 border-dashed border-line bg-ink pt-[35%] text-dim hover:border-butter hover:text-butter"
                >
                  <Plus size={20} aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="bucket-front relative z-10 -mt-[7%] grid h-32 place-items-center sm:h-40">
        <div className="rounded-2xl bg-ink px-6 pb-1.5 pt-2.5 text-center">
          <p aria-live="polite" className="font-display text-lg font-extrabold leading-tight">
            {films.length ? `${films.length} of ${MAX_PICKS} picked` : "Your bucket is empty"}
          </p>
          {films.length > 0 ? (
            <button type="button" onClick={clearBucket} className="min-h-10 text-sm font-medium underline">
              Empty the bucket
            </button>
          ) : (
            <p className="text-sm">Add a film you love</p>
          )}
        </div>
      </div>
    </section>
  );
}
