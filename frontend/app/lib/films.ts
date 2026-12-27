import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Film } from "./types";

type Similar = Record<string, [id: number, score: number][]>;

function load<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", file), "utf-8"));
}

// Parsed once per server instance.
const films = load<Film[]>("movies.json");
const similar = load<Similar>("similar.json");
const byId = new Map(films.map((f) => [f.id, f]));

const byPopularity = [...films].sort((a, b) => b.popularity - a.popularity);

const MIN_VOTES_TO_RANK = 200; // stops a 10/10 from three voters topping the list

export const getFilm = (id: number) => byId.get(id);

/** Titles are not unique; the most-voted film wins. Used for pre-id links and lists. */
export function getFilmByTitle(title: string): Film | undefined {
  return films
    .filter((f) => f.title === title)
    .sort((a, b) => b.votes - a.votes)[0];
}

// ── Search ───────────────────────────────────────────────────────────────────

const normalise = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const searchable = byPopularity.map((film) => ({ film, name: normalise(film.title) }));

export function searchFilms(query: string, limit = 7): Film[] {
  const q = normalise(query);
  if (!q) return [];
  const tiers: Film[][] = [[], [], [], []];
  for (const { film, name } of searchable) {
    if (name === q) tiers[0].push(film);
    else if (name.startsWith(q)) tiers[1].push(film);
    else if (name.includes(` ${q}`)) tiers[2].push(film);
    else if (name.includes(q)) tiers[3].push(film);
  }
  return tiers.flat().slice(0, limit);
}

// ── Browse ───────────────────────────────────────────────────────────────────

export const SORTS = {
  popular: "Most popular",
  rating: "Highest rated",
  newest: "Newest first",
  oldest: "Oldest first",
} as const;
export type Sort = keyof typeof SORTS;

export interface BrowseFilters {
  genre?: string;
  language?: string;
  decade?: number;
  rating?: number;
  person?: string;
  sort: Sort;
}

type Params = Record<string, string | string[] | undefined>;

export function parseFilters(params: Params): BrowseFilters {
  const one = (key: string) => {
    const v = params[key];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const num = (key: string) => Number(one(key)) || undefined;
  const sort = one("sort");
  return {
    genre: one("genre"),
    language: one("language"),
    decade: num("decade"),
    rating: num("rating"),
    person: one("person"),
    sort: sort && Object.hasOwn(SORTS, sort) ? (sort as Sort) : "popular",
  };
}

export function browseFilms(f: BrowseFilters): Film[] {
  const list = byPopularity.filter(
    (m) =>
      (!f.genre || m.genres.includes(f.genre)) &&
      (!f.language || m.language === f.language) &&
      (!f.decade || (m.year >= f.decade && m.year < f.decade + 10)) &&
      (!f.rating || m.rating >= f.rating) &&
      (!f.person || m.director === f.person || m.cast.includes(f.person))
  );
  if (f.sort === "rating") {
    const enough = (m: Film) => Number(m.votes >= MIN_VOTES_TO_RANK);
    list.sort((a, b) => enough(b) - enough(a) || b.rating - a.rating);
  } else if (f.sort === "newest") list.sort((a, b) => b.year - a.year);
  else if (f.sort === "oldest") list.sort((a, b) => (a.year || 9999) - (b.year || 9999));
  return list;
}

function countBy(values: (string | number)[]) {
  const counts = new Map<string | number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return counts;
}

export const facets = {
  genres: [...countBy(films.flatMap((f) => f.genres))]
    .sort((a, b) => b[1] - a[1])
    .map(([g]) => g as string),
  languages: [...countBy(films.map((f) => f.language))]
    .sort((a, b) => b[1] - a[1])
    .map(([l]) => l as string),
  decades: [...new Set(films.filter((f) => f.year).map((f) => Math.floor(f.year / 10) * 10))].sort(
    (a, b) => b - a
  ),
};

/** Widely seen films, spread over genres and directors, to pick a first favourite from. */
export function starterFilms(limit: number): Film[] {
  const directors = new Set<string>();
  const genres = new Map<string, number>();
  const picks: Film[] = [];
  for (const f of [...films].sort((a, b) => b.votes - a.votes)) {
    const genre = f.genres[0];
    if (directors.has(f.director) || (genres.get(genre) ?? 0) >= Math.ceil(limit / 6)) continue;
    directors.add(f.director);
    genres.set(genre, (genres.get(genre) ?? 0) + 1);
    picks.push(f);
    if (picks.length === limit) break;
  }
  return picks;
}

// ── Recommendations ──────────────────────────────────────────────────────────

const keywordCounts = countBy(films.flatMap((f) => f.keywords));
// Tags about the production rather than the story: true, but no reason to watch.
const DULL_KEYWORDS =
  /stinger|independent film|woman director|based on|sequel|3d|remake|nudity|sex|rape|violence|suicide|film|movie/;

const stem = (title: string) =>
  title
    .toLowerCase()
    .split(/:| - /)[0]
    .replace(/\s+(part\s+)?(\d+|[ivx]+)$/, "")
    .trim();

function explain(seed: Film, film: Film): string {
  const sharedCast = film.cast.filter((c) => seed.cast.includes(c));
  const sharedKeywords = film.keywords
    .filter((k) => seed.keywords.includes(k))
    .sort((a, b) => keywordCounts.get(a)! - keywordCounts.get(b)!);

  if (stem(seed.title) === stem(film.title) && (sharedCast.length || sharedKeywords.length)) {
    return "Same series";
  }
  if (film.director && film.director === seed.director) return `Also directed by ${film.director}`;
  if (sharedCast.length) return `Also stars ${sharedCast[0]}`;

  const themes = sharedKeywords.filter((k) => !DULL_KEYWORDS.test(k)).slice(0, 2);
  if (themes.length) return `Shared themes: ${themes.join(", ")}`;
  const genres = film.genres.filter((g) => seed.genres.includes(g)).slice(0, 2);
  return genres.length ? `Similar ${genres.join(" and ").toLowerCase()}` : "Similar story";
}

export interface Match {
  film: Film;
  because: Film;
  reason: string;
}

/** Films close to any of the seeds; being close to several adds up. */
export function recommend(seedIds: number[], limit: number): Match[] {
  const seeds = seedIds.flatMap((id) => byId.get(id) ?? []);
  const seen = new Set(seeds.map((s) => s.id));
  const totals = new Map<number, { total: number; best: number; because: Film }>();

  for (const seed of seeds) {
    for (const [id, score] of similar[seed.id] ?? []) {
      if (seen.has(id)) continue;
      const entry = totals.get(id);
      if (!entry) totals.set(id, { total: score, best: score, because: seed });
      else {
        entry.total += score;
        if (score > entry.best) Object.assign(entry, { best: score, because: seed });
      }
    }
  }

  return [...totals]
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, limit)
    .map(([id, { because }]) => {
      const film = byId.get(id)!;
      return { film, because, reason: explain(because, film) };
    });
}
