import "server-only";
import type { Film, FilmCard } from "./types";

const DAY = 60 * 60 * 24;

async function tmdb<T>(path: string): Promise<T | null> {
  const key = process.env.TMDB_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`https://api.themoviedb.org/3${path}?api_key=${key}`, {
      next: { revalidate: 7 * DAY },
      signal: AbortSignal.timeout(4000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null; // artwork is optional: the page still works without it
  }
}

export async function getArtwork(id: number) {
  const data = await tmdb<{ poster_path: string | null; backdrop_path: string | null }>(`/movie/${id}`);
  return { poster: data?.poster_path ?? null, backdrop: data?.backdrop_path ?? null };
}

/** YouTube video key of the film's trailer. */
export async function getTrailer(id: number): Promise<string | null> {
  const data = await tmdb<{ results: { type: string; site: string; key: string; official: boolean }[] }>(
    `/movie/${id}/videos`
  );
  const trailers = data?.results.filter((v) => v.site === "YouTube" && v.type === "Trailer") ?? [];
  return (trailers.find((v) => v.official) ?? trailers[0])?.key ?? null;
}

export async function toCard(film: Film): Promise<FilmCard> {
  const { id, title, year, rating, genres } = film;
  return { id, title, year, rating, genres, poster: (await getArtwork(id)).poster };
}

export const toCards = (films: Film[]) => Promise.all(films.map(toCard));
