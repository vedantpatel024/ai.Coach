import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { listHistoryItems, type HistoryItemType } from "@/lib/dal/history";

const VALID_TYPES = new Set(["all", "chat", "resume", "roadmap", "cover_letter"]);

export async function GET(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawType = searchParams.get("type") ?? "all";
  const type = VALID_TYPES.has(rawType)
    ? (rawType as HistoryItemType | "all")
    : "all";
  const limit = Number(searchParams.get("limit") ?? 25);

  const items = await listHistoryItems(auth.supabase, auth.user.id, {
    type,
    limit: Number.isFinite(limit) ? limit : 25,
  });

  return NextResponse.json({ items });
}
