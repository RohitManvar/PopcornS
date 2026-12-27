import { NextResponse } from "next/server";
import { checkTmdb } from "../../lib/tmdb";

export const dynamic = "force-dynamic";

export async function GET() {
  const tmdb = await checkTmdb();
  return NextResponse.json({ tmdb }, { status: tmdb === "ok" ? 200 : 503 });
}
