import { NextRequest, NextResponse } from "next/server";
import { recommend } from "../../lib/films";
import { MAX_PICKS } from "../../lib/format";
import { toCard } from "../../lib/tmdb";
import type { Recommendation } from "../../lib/types";

export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, MAX_PICKS);

  if (!ids.length) {
    return NextResponse.json({ error: "Pass ?ids= with one or more film ids" }, { status: 400 });
  }

  const films: Recommendation[] = await Promise.all(
    recommend(ids, 36).map(async ({ film, because, reason }) => ({
      ...(await toCard(film)),
      because: because.title,
      reason,
    }))
  );
  return NextResponse.json({ films });
}
