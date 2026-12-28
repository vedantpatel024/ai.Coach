"use client";

import { useState, useRef, useEffect } from "react";
import {
  Copy,
  Check,
  Loader2,
  MessageSquarePlus,
  Send,
  Square,
  RotateCcw,
  Sparkles,
  MessageSquareText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ConversationRow, MessageRow } from "@/lib/dal/chat";

const STARTER_PROMPTS = [
  "How should I prepare for a Full Stack React interview in 4 weeks?",
  "What projects stand out for an entry-level backend engineer portfolio?",
  "How do I explain a career gap or transition honestly in an interview?",
  "Review what skills I should focus on next based on my profile.",
];

interface ChatWorkspaceProps {
  initialConversations: ConversationRow[];
  initialConversationId?: string | null;
  initialMessages?: MessageRow[];
}

export function ChatWorkspace({
  initialConversations,
  initialConversationId = null,
  initialMessages = [],
}: ChatWorkspaceProps) {
  const [conversations, setConversations] =
    useState<ConversationRow[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<MessageRow[]>(initialMessages);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  async function selectConversation(id: string) {
    if (streaming) return;
    setLoadingThread(true);
    setError(null);
    setActiveId(id);
    try {
      const res = await fetch(
        `/api/ai/chat?conversationId=${encodeURIComponent(id)}`
      );
      const data = (await res.json()) as {
        messages?: MessageRow[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to load conversation.");
        return;
      }
      setMessages(data.messages ?? []);
    } catch {
      setError("Network error while loading conversation.");
    } finally {
      setLoadingThread(false);
    }
  }

  function startNewChat() {
    if (streaming) return;
    setActiveId(null);
    setMessages([]);
    setError(null);
  }

  async function refreshConversations() {
    try {
      const res = await fetch("/api/ai/chat");
      if (res.ok) {
        const data = (await res.json()) as { conversations?: ConversationRow[] };
        if (data.conversations) {
          setConversations(data.conversations);
        }
      }
    } catch {
      // Non-blocking refresh
    }
  }

  async function sendMessage(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || streaming) return;

    setError(null);
    setLastPrompt(text);
    if (!textOverride) setInput("");

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAssistantId = `temp-ai-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        conversation_id: activeId ?? "pending",
        user_id: "",
        role: "user",
        content: text,
        created_at: new Date().toISOString(),
      },
      {
        id: tempAssistantId,
        conversation_id: activeId ?? "pending",
        user_id: "",
        role: "assistant",
        content: "",
        created_at: new Date().toISOString(),
      },
    ]);

    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId ?? undefined,
          message: text,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errData.error ?? "Failed to get AI response.");
      }

      if (!res.body) {
        throw new Error("Empty response stream.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;

          const parsed = JSON.parse(payload) as {
            text?: string;
            done?: boolean;
            conversationId?: string;
            error?: string;
          };

          if (parsed.error) {
            throw new Error(parsed.error);
          }

          if (parsed.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, content: m.content + parsed.text }
                  : m
              )
            );
          }

          if (parsed.done && parsed.conversationId) {
            setActiveId(parsed.conversationId);
            void refreshConversations();
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAssistantId && !m.content
              ? { ...m, content: "(Generation stopped by user)" }
              : m
          )
        );
      } else {
        setError((err as Error).message || "Unable to reach AI Coach.");
        setMessages((prev) => prev.filter((m) => m.id !== tempAssistantId));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  function stopStreaming() {
    abortRef.current?.abort();
  }

  async function copyContent(id: string, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      {/* Conversations Sidebar */}
      <Card className="flex flex-col p-3 lg:h-[calc(100vh-10rem)]">
        <Button
          onClick={startNewChat}
          variant="dark"
          className="mb-3 w-full justify-start gap-2"
          disabled={streaming}
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          New Career Chat
        </Button>

        <div className="flex-1 space-y-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              No saved chats yet. Ask a question to start.
            </p>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => selectConversation(conv.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors",
                  activeId === conv.id
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <MessageSquareText
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{conv.title}</span>
              </button>
            ))
          )}
        </div>
      </Card>

      {/* Main Chat Panel */}
      <Card className="flex min-h-[540px] flex-col overflow-hidden lg:h-[calc(100vh-10rem)]">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loadingThread ? (
            <div className="space-y-4">
              <div className="h-12 w-2/3 animate-pulse rounded-xl bg-secondary" />
              <div className="h-24 w-4/5 animate-pulse rounded-xl bg-secondary" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold">
                Ask Your AI Career Coach
              </h2>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Get practical guidance on interviews, skill gaps, projects, and
                job transitions. Your chats are saved privately to your account.
              </p>
              <div className="mt-6 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-border bg-background p-3 text-left text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-accent/50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-1",
                    msg.role === "user" ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-secondary/40 text-foreground"
                    )}
                  >
                    {msg.content ||
                      (streaming ? (
                        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Thinking...
                        </span>
                      ) : null)}
                  </div>

                  {msg.role === "assistant" && msg.content && (
                    <button
                      type="button"
                      onClick={() => copyContent(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 px-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <span>{error}</span>
            {lastPrompt && !streaming && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => sendMessage(lastPrompt)}
                className="h-7 gap-1 text-xs"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </Button>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="border-t border-border bg-card p-3 sm:p-4"
        >
          <div className="flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="Ask a career question... (Enter to send, Shift+Enter for new line)"
              rows={2}
              maxLength={4000}
              disabled={streaming}
              className="min-h-[48px] resize-none"
            />
            {streaming ? (
              <Button
                type="button"
                variant="destructive"
                onClick={stopStreaming}
                className="h-11 shrink-0 gap-1.5"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={!input.trim()}
                className="h-11 shrink-0 gap-1.5"
              >
                <Send className="h-4 w-4" />
                Send
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
