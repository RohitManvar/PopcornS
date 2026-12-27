import { NextRequest, NextResponse } from "next/server";
import { recommend } from "../../lib/films";
import { MAX_PICKS } from "../../lib/format";
import { toCard } from "../../lib/artwork";
import type { Recommendation } from "../../lib/types";

export function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, MAX_PICKS);

  if (!ids.length) {
    return NextResponse.json({ error: "Pass ?ids= with one or more film ids" }, { status: 400 });
  }

  const films: Recommendation[] = recommend(ids, 36).map(({ film, because, reason }) => ({
    ...toCard(film),
    because: because.title,
    reason,
  }));
  return NextResponse.json({ films });
}
