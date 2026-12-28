import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";

export async function DELETE() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { supabase, user } = auth;

  // Delete all resume files from private storage first
  const { data: resumes } = await supabase
    .from("resumes")
    .select("storage_path")
    .eq("user_id", user.id);

  const paths = (resumes ?? []).map((r) => r.storage_path).filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from("resumes").remove(paths);
  }

  await Promise.all([
    supabase.from("conversations").delete().eq("user_id", user.id),
    supabase.from("resumes").delete().eq("user_id", user.id),
    supabase.from("roadmaps").delete().eq("user_id", user.id),
    supabase.from("cover_letters").delete().eq("user_id", user.id),
    supabase.from("profiles").delete().eq("user_id", user.id),
  ]);

  return NextResponse.json({ cleared: true });
}
