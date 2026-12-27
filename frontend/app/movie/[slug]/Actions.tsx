"use client";

import { useRouter } from "next/navigation";
import { Bookmark, Play, Popcorn, Share2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useToast } from "../../components/Toast";
import { MAX_PICKS } from "../../lib/format";
import { addRecent, addToBucket, toggleSaved, useBucket, useSaved } from "../../lib/library";
import type { FilmCard } from "../../lib/types";

export default function Actions({ film, trailer }: { film: FilmCard; trailer: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const isSaved = useSaved().some((f) => f.id === film.id);
  const bucket = useBucket();
  const inBucket = bucket.some((f) => f.id === film.id);
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    addRecent(film);
    // Only when the film changes, not on every new `film` object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [film.id]);

  function pick() {
    if (!inBucket && bucket.length >= MAX_PICKS) {
      return toast("Your bucket is full. Remove a film to add another.");
    }
    addToBucket(film);
    router.push("/");
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: film.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("Couldn't share the link");
    }
  }

  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {trailer ? (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setPlaying(true);
            dialog.current?.showModal();
          }}
        >
          <Play size={18} aria-hidden className="fill-current" /> Watch trailer
        </button>
      ) : (
        <a
          className="btn btn-primary"
          target="_blank"
          rel="noreferrer"
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${film.title} ${film.year || ""} trailer`)}`}
        >
          <Play size={18} aria-hidden className="fill-current" /> Find trailer on YouTube
        </a>
      )}
      <button
        type="button"
        aria-pressed={isSaved}
        className="btn"
        onClick={() => {
          toggleSaved(film);
          toast(isSaved ? "Removed from my list" : "Saved to my list");
        }}
      >
        <Bookmark size={18} aria-hidden className={isSaved ? "fill-butter text-butter" : ""} />
        {isSaved ? "Saved" : "Save"}
      </button>
      <button type="button" className="btn" onClick={pick}>
        <Popcorn size={18} aria-hidden /> {inBucket ? "See your matches" : "Add to bucket"}
      </button>
      <button type="button" className="btn" onClick={share}>
        <Share2 size={18} aria-hidden /> Share
      </button>

      <dialog
        ref={dialog}
        aria-label={`${film.title} trailer`}
        onClose={() => setPlaying(false)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto max-h-none w-[min(64rem,calc(100vw-2rem),calc((100dvh-6rem)*16/9))] bg-transparent text-cream"
      >
        <button type="button" onClick={() => dialog.current?.close()} className="btn mb-3 ml-auto flex">
          <X size={18} aria-hidden /> Close
        </button>
        {playing && trailer && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${trailer}?autoplay=1&rel=0`}
            title={`${film.title} trailer`}
            allow="autoplay; encrypted-media; fullscreen"
            className="aspect-video w-full rounded-xl bg-black"
          />
        )}
      </dialog>
    </div>
  );
}
