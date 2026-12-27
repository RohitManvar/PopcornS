"use client";

import Link from "next/link";
import { Check, Download } from "lucide-react";
import { useState } from "react";
import FilmCard from "../components/FilmCard";
import { toggleWatched, useSaved } from "../lib/library";

export default function MyList() {
  const saved = useSaved();
  const [showWatched, setShowWatched] = useState(false);
  const watched = saved.filter((f) => f.watched);
  const toWatch = saved.filter((f) => !f.watched);
  const films = showWatched ? watched : toWatch;

  function download() {
    const text = saved.map((f) => `${f.watched ? "[x]" : "[ ]"} ${f.title} (${f.year})`).join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "popcorns-list.txt" }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="shell pt-8 sm:pt-12">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">My list</h1>
      {saved.length === 0 ? (
        <div className="mt-6 rounded-xl bg-seat p-8 sm:p-12">
          <h2 className="text-2xl font-bold">Nothing saved yet</h2>
          <p className="mt-2 max-w-prose text-dim">
            Tap the bookmark on any film to keep it here. Your list stays in this browser, so there&apos;s no
            account to make.
          </p>
          <Link href="/" className="btn btn-primary mt-5">Find a film</Link>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {[
              { label: `To watch (${toWatch.length})`, value: false },
              { label: `Watched (${watched.length})`, value: true },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                aria-pressed={showWatched === tab.value}
                onClick={() => setShowWatched(tab.value)}
                className={`btn ${showWatched === tab.value ? "btn-primary" : ""}`}
              >
                {tab.label}
              </button>
            ))}
            <button type="button" onClick={download} className="btn sm:ml-auto">
              <Download size={18} aria-hidden /> Download list
            </button>
          </div>
          {films.length === 0 && (
            <p className="mt-8 text-lg text-dim">
              {showWatched ? "Mark a film as watched and it moves here." : "You've watched everything on your list."}
            </p>
          )}
          <div className="film-grid mt-8">
            {films.map((film) => (
              <FilmCard
                key={film.id}
                film={film}
                footer={
                  <button
                    type="button"
                    aria-pressed={!!film.watched}
                    aria-label={`Watched ${film.title}`}
                    onClick={() => toggleWatched(film.id)}
                    className="btn relative mt-3 w-full px-2 text-sm"
                  >
                    <Check size={16} aria-hidden /> {film.watched ? "Move to to-watch" : "Mark as watched"}
                  </button>
                }
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
