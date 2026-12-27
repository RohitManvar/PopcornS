import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Film, FilmCard } from "./types";

type Links = [poster: string | null, backdrop: string | null, trailer: string | null];

// Saved by fetch_artwork.py, so the site needs no TMDB key.
const artwork: Record<string, Links> = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "data", "artwork.json"), "utf-8")
);

/** TMDB image paths and a YouTube video key. */
export function getArtwork(id: number) {
  const [poster, backdrop, trailer] = artwork[id] ?? [null, null, null];
  return { poster, backdrop, trailer };
}

export function toCard({ id, title, year, rating, genres }: Film): FilmCard {
  return { id, title, year, rating, genres, poster: getArtwork(id).poster };
}
