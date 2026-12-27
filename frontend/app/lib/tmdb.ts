import "server-only";
import type { Film, FilmCard } from "./types";

const DAY = 60 * 60 * 24;

/** Reads the key, forgiving the spaces and quotes that creep in when pasting. */
const apiKey = () => (process.env.TMDB_KEY || process.env.TMDB_API_KEY || "").trim().replace(/^["']|["']$/g, "");

/** TMDB issues a short API key (sent in the URL) and a long read token (sent as a header). */
function request(path: string, key: string, init: RequestInit) {
  const isToken = key.startsWith("eyJ");
  return fetch(`https://api.themoviedb.org/3${path}${isToken ? "" : `?api_key=${encodeURIComponent(key)}`}`, {
    ...init,
    headers: isToken ? { Authorization: `Bearer ${key}` } : undefined,
    signal: AbortSignal.timeout(4000),
  });
}

async function tmdb<T>(path: string): Promise<T | null> {
  const key = apiKey();
  if (!key) return null;
  try {
    const res = await request(path, key, { next: { revalidate: 7 * DAY } });
    if (res.ok) return await res.json();
    console.error(`TMDB answered ${res.status} for ${path}`);
  } catch (error) {
    console.error(`TMDB request failed for ${path}: ${(error as Error).name}`);
  }
  return null; // artwork is optional: the page still works without it
}

/** Says why artwork is missing, without revealing the key. */
export async function checkTmdb(): Promise<string> {
  const key = apiKey();
  if (!key) {
    // Names only, never values: enough to spot a typo or a blank entry.
    const similar = Object.keys(process.env).filter((name) => /tmdb/i.test(name));
    const where = process.env.VERCEL_ENV ?? "local";
    if (!similar.length) return `No TMDB variable exists in the ${where} environment`;
    return `No usable key in the ${where} environment. Found: ${similar
      .map((name) => `${name}${process.env[name]?.trim() ? "" : " (blank)"}`)
      .join(", ")}`;
  }
  try {
    const res = await request("/configuration", key, { cache: "no-store" });
    if (res.ok) return "ok";
    return res.status === 401 ? "TMDB rejected the key" : `TMDB answered ${res.status}`;
  } catch {
    return "TMDB could not be reached";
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
