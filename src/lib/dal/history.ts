import type { SupabaseClient } from "@supabase/supabase-js";

export type HistoryItemType = "chat" | "resume" | "roadmap" | "cover_letter";

export interface HistoryItem {
  id: string;
  type: HistoryItemType;
  title: string;
  subtitle: string;
  href: string;
  createdAt: string;
}

export async function listHistoryItems(
  supabase: SupabaseClient,
  userId: string,
  options?: { type?: HistoryItemType | "all"; limit?: number }
): Promise<HistoryItem[]> {
  const filterType = options?.type ?? "all";
  const limit = Math.min(Math.max(options?.limit ?? 20, 1), 50);
  const items: HistoryItem[] = [];

  if (filterType === "all" || filterType === "chat") {
    const { data } = await supabase
      .from("conversations")
      .select("id, title, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    for (const row of data ?? []) {
      items.push({
        id: row.id,
        type: "chat",
        title: row.title || "Career Q&A Chat",
        subtitle: "AI Career Q&A Conversation",
        href: `/chat?id=${row.id}`,
        createdAt: row.created_at,
      });
    }
  }

  if (filterType === "all" || filterType === "resume") {
    const { data } = await supabase
      .from("resume_analyses")
      .select("id, target_role, overall_score, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    for (const row of data ?? []) {
      items.push({
        id: row.id,
        type: "resume",
        title: row.target_role || "Resume Analysis",
        subtitle: `Guidance Score: ${row.overall_score}/100`,
        href: `/resume`,
        createdAt: row.created_at,
      });
    }
  }

  if (filterType === "all" || filterType === "roadmap") {
    const { data } = await supabase
      .from("roadmaps")
      .select("id, title, duration_label, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    for (const row of data ?? []) {
      items.push({
        id: row.id,
        type: "roadmap",
        title: row.title,
        subtitle: `Roadmap · ${row.duration_label}`,
        href: `/roadmap`,
        createdAt: row.created_at,
      });
    }
  }

  if (filterType === "all" || filterType === "cover_letter") {
    const { data } = await supabase
      .from("cover_letters")
      .select("id, job_title, company_name, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    for (const row of data ?? []) {
      items.push({
        id: row.id,
        type: "cover_letter",
        title: row.job_title,
        subtitle: row.company_name
          ? `Cover Letter · ${row.company_name}`
          : "Cover Letter Draft",
        href: `/cover-letter`,
        createdAt: row.created_at,
      });
    }
  }

  items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return items.slice(0, limit);
}

export async function deleteHistoryItem(
  supabase: SupabaseClient,
  userId: string,
  type: HistoryItemType,
  id: string
): Promise<boolean> {
  if (type === "chat") {
    const { error } = await supabase
      .from("conversations")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    return !error;
  }

  if (type === "roadmap") {
    const { error } = await supabase
      .from("roadmaps")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    return !error;
  }

  if (type === "cover_letter") {
    const { error } = await supabase
      .from("cover_letters")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    return !error;
  }

  if (type === "resume") {
    const { data: analysis } = await supabase
      .from("resume_analyses")
      .select("id, resume_id")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    if (!analysis) return false;

    const { data: resume } = await supabase
      .from("resumes")
      .select("id, storage_path")
      .eq("id", analysis.resume_id)
      .eq("user_id", userId)
      .maybeSingle();

    if (resume?.storage_path) {
      await supabase.storage.from("resumes").remove([resume.storage_path]);
    }

    const { error } = await supabase
      .from("resumes")
      .delete()
      .eq("id", analysis.resume_id)
      .eq("user_id", userId);

    return !error;
  }

  return false;
}
