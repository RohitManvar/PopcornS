import { NextRequest, NextResponse } from "next/server";
import { searchFilms } from "../../lib/films";
import { toCard } from "../../lib/artwork";

export function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  return NextResponse.json({ films: searchFilms(q).map(toCard) });
}
