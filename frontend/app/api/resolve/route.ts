import { NextRequest, NextResponse } from "next/server";
import { getFilmByTitle } from "../../lib/films";
import { toCards } from "../../lib/tmdb";

/** Turns a list of titles (how watchlists used to be stored) into films. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.titles)) {
    return NextResponse.json({ error: "Expected { titles: string[] }" }, { status: 400 });
  }
  const films = body.titles.slice(0, 200).flatMap((t: unknown) => getFilmByTitle(String(t)) ?? []);
  return NextResponse.json({ films: await toCards(films) });
}
