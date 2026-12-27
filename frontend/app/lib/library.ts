"use client";

import { useSyncExternalStore } from "react";
import { MAX_PICKS } from "./format";
import type { FilmCard } from "./types";

export interface SavedFilm extends FilmCard {
  watched?: boolean;
}

/** A list kept in localStorage and shared by every component (and open tab) that reads it. */
function createList<T extends FilmCard>(key: string) {
  const EMPTY: T[] = [];
  const listeners = new Set<() => void>();
  let raw: string | null = null;
  let value = EMPTY;

  function read(): T[] {
    let next: string | null = null;
    try {
      next = localStorage.getItem(key);
      if (next !== raw) {
        const parsed = next ? JSON.parse(next) : EMPTY;
        value = Array.isArray(parsed) ? parsed : EMPTY;
      }
    } catch {
      value = raw === next ? value : EMPTY; // storage blocked or corrupted
    }
    raw = next;
    return value;
  }

  function set(update: (list: T[]) => T[]) {
    const next = update(read());
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      value = next; // storage blocked: keep it for this visit
    }
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  }

  const use = () => useSyncExternalStore(subscribe, read, () => EMPTY);
  return { use, set, read };
}

const card = ({ id, title, year, rating, genres, poster }: FilmCard): FilmCard => ({
  id, title, year, rating, genres, poster,
});

// ── My list ──
const saved = createList<SavedFilm>("popcorns-list");
export const useSaved = saved.use;
export const toggleSaved = (film: FilmCard) =>
  saved.set((l) => (l.some((f) => f.id === film.id) ? l.filter((f) => f.id !== film.id) : [card(film), ...l]));
export const toggleWatched = (id: number) =>
  saved.set((l) => l.map((f) => (f.id === id ? { ...f, watched: !f.watched } : f)));

// ── Bucket: the favourites that recommendations are based on ──
const bucket = createList<FilmCard>("popcorns-bucket");
export const useBucket = bucket.use;
export const removeFromBucket = (id: number) => bucket.set((l) => l.filter((f) => f.id !== id));
export const clearBucket = () => bucket.set(() => []);
export const addToBucket = (film: FilmCard) =>
  bucket.set((l) => (l.length >= MAX_PICKS || l.some((f) => f.id === film.id) ? l : [...l, card(film)]));

// ── Recently viewed ──
const recent = createList<FilmCard>("popcorns-recent");
export const useRecent = recent.use;
export const addRecent = (film: FilmCard) =>
  recent.set((l) => [card(film), ...l.filter((f) => f.id !== film.id)].slice(0, 12));

/** Fills in posters for films that were stored while artwork was unavailable. */
export async function repairPosters() {
  const lists = [saved, bucket, recent];
  const ids = new Set(lists.flatMap((l) => l.read().filter((f) => !f.poster).map((f) => f.id)));
  if (!ids.size) return;
  try {
    const res = await fetch("/api/resolve", { method: "POST", body: JSON.stringify({ ids: [...ids] }) });
    if (!res.ok) return;
    const { films } = (await res.json()) as { films: FilmCard[] };
    const posters = new Map(films.flatMap((f) => (f.poster ? [[f.id, f.poster]] : [])));
    if (!posters.size) return;
    const fill = <T extends FilmCard>(l: T[]) => l.map((f) => ({ ...f, poster: f.poster ?? posters.get(f.id) ?? null }));
    saved.set(fill);
    bucket.set(fill);
    recent.set(fill);
  } catch {
    // They keep their title cards.
  }
}

/** Carries over watchlists saved by the first version of the site, which stored titles. */
export async function migrateOldWatchlist() {
  const OLD_KEY = "cinematic-watchlist";
  try {
    const titles = JSON.parse(localStorage.getItem(OLD_KEY) ?? "[]");
    if (Array.isArray(titles) && titles.length) {
      const res = await fetch("/api/resolve", { method: "POST", body: JSON.stringify({ titles }) });
      if (!res.ok) return; // try again next visit
      const { films } = (await res.json()) as { films: FilmCard[] };
      saved.set((l) => [...l, ...films.filter((f) => !l.some((s) => s.id === f.id))]);
    }
    localStorage.removeItem(OLD_KEY);
  } catch {
    // Nothing worth interrupting the visit for.
  }
}
