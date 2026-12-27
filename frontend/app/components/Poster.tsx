"use client";

import { useState } from "react";
import { posterUrl } from "../lib/format";

interface Props {
  film: { id: number; title: string; poster: string | null };
  width?: 92 | 185 | 342 | 500;
  /** Thumbnail: the fallback uses small text, or none at the tiniest size. */
  small?: boolean;
  eager?: boolean;
}

/** Fills its parent, which sets the size. Films without artwork get a title card. */
export default function Poster({ film, width = 342, small, eager }: Props) {
  const [failed, setFailed] = useState<string | null>(null);

  if (film.poster && failed !== film.poster) {
    return (
      // TMDB's CDN already serves resized images, so next/image would only add a hop.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        // The image can fail before React attaches onError to server-rendered HTML.
        ref={(img) => {
          if (img?.complete && !img.naturalWidth && img.src) setFailed(film.poster);
        }}
        src={posterUrl(film.poster, width)}
        alt=""
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailed(film.poster)}
        className="absolute inset-0 h-full w-full bg-seat object-cover"
      />
    );
  }

  const hue = (film.id * 47) % 360;
  return (
    <div
      aria-hidden
      className={`absolute inset-0 flex overflow-hidden text-left ${small ? "items-start p-2" : "items-end p-3"}`}
      style={{ background: `linear-gradient(160deg, oklch(0.46 0.1 ${hue}), oklch(0.26 0.07 ${hue + 40}))` }}
    >
      {width > 92 && (
        <span className={`line-clamp-5 font-display font-bold leading-[1.1] ${small ? "text-xs" : "text-xl"}`}>
          {film.title}
        </span>
      )}
    </div>
  );
}
