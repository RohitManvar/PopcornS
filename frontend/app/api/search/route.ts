import { NextRequest, NextResponse } from "next/server";
import { searchFilms } from "../../lib/films";
import { toCards } from "../../lib/tmdb";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  return NextResponse.json({ films: await toCards(searchFilms(q)) });
}
