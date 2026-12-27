import { NextRequest, NextResponse } from "next/server";
import { browseFilms, parseFilters } from "../lib/films";
import { filmHref } from "../lib/format";

/** Redirects to a random good film, within the browse filters if any are given. */
export function GET(req: NextRequest) {
  const all = browseFilms(parseFilters(Object.fromEntries(req.nextUrl.searchParams)));
  const good = all.filter((f) => f.rating >= 6.5 && f.votes >= 200);
  const pool = good.length ? good : all;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const res = NextResponse.redirect(new URL(pick ? filmHref(pick) : "/browse", req.url));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
