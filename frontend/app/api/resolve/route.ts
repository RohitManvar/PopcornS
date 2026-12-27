import { NextRequest, NextResponse } from "next/server";
import { toCard } from "../../lib/artwork";
import { getFilm, getFilmByTitle } from "../../lib/films";

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value.slice(0, 200) : []);

/** Looks films up by id, or by title (how watchlists used to be stored). */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const films = [
    ...list(body?.ids).map((id) => getFilm(Number(id))),
    ...list(body?.titles).map((title) => getFilmByTitle(String(title))),
  ].flatMap((film) => film ?? []);
  return NextResponse.json({ films: films.map(toCard) });
}
