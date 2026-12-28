import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { deleteHistoryItem, type HistoryItemType } from "@/lib/dal/history";

const typeSchema = z.enum(["chat", "resume", "roadmap", "cover_letter"]);
const idSchema = z.string().uuid();

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { type, id } = await context.params;
  const parsedType = typeSchema.safeParse(type);
  const parsedId = idSchema.safeParse(id);

  if (!parsedType.success || !parsedId.success) {
    return NextResponse.json({ error: "Invalid history item." }, { status: 400 });
  }

  const deleted = await deleteHistoryItem(
    auth.supabase,
    auth.user.id,
    parsedType.data as HistoryItemType,
    parsedId.data
  );

  if (!deleted) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
