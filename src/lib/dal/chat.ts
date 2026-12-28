import type { SupabaseClient } from "@supabase/supabase-js";

export interface ConversationRow {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export async function listConversations(
  supabase: SupabaseClient,
  userId: string,
  limit = 20
): Promise<ConversationRow[]> {
  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as ConversationRow[];
}

export async function getConversationMessages(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string
): Promise<MessageRow[]> {
  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (convErr) throw new Error(convErr.message);
  if (!conv) return [];

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) throw new Error(error.message);
  return (data ?? []) as MessageRow[];
}

export async function createConversation(
  supabase: SupabaseClient,
  userId: string,
  title: string
): Promise<ConversationRow> {
  const cleanTitle = title.trim().slice(0, 80) || "New Career Chat";
  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: userId, title: cleanTitle })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create conversation");
  }
  return data as ConversationRow;
}

export async function appendMessage(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
  role: "user" | "assistant",
  content: string
): Promise<MessageRow> {
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      user_id: userId,
      role,
      content,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to save message");
  }

  await supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId);

  return data as MessageRow;
}
