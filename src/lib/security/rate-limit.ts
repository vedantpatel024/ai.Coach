import type { SupabaseClient } from "@supabase/supabase-js";

export type AiFeature = "chat" | "resume" | "roadmap" | "cover_letter";
export type AiUsageStatus = "success" | "error" | "rate_limited";

const WINDOW_MINUTES = 15;
const MAX_REQUESTS_PER_WINDOW = 30;

export async function checkUserRateLimit(
  supabase: SupabaseClient,
  userId: string
): Promise<{ allowed: boolean; remaining: number }> {
  const windowStart = new Date(
    Date.now() - WINDOW_MINUTES * 60 * 1000
  ).toISOString();

  const { count, error } = await supabase
    .from("ai_usage_events")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", windowStart);

  if (error) {
    // Fail open only if telemetry query errors, but log safely without secrets
    console.error("Rate limit check error:", error.message);
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW };
  }

  const used = count ?? 0;
  const remaining = Math.max(0, MAX_REQUESTS_PER_WINDOW - used);
  return {
    allowed: used < MAX_REQUESTS_PER_WINDOW,
    remaining,
  };
}

export async function recordAiUsageEvent(
  supabase: SupabaseClient,
  params: {
    userId: string;
    feature: AiFeature;
    model: string;
    status: AiUsageStatus;
    latencyMs: number;
  }
) {
  const { error } = await supabase.from("ai_usage_events").insert({
    user_id: params.userId,
    feature: params.feature,
    model: params.model,
    status: params.status,
    latency_ms: Math.max(0, Math.round(params.latencyMs)),
  });

  if (error) {
    console.error("Failed to record AI usage event:", error.message);
  }
}
