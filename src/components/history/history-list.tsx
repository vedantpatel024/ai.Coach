"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FileSearch,
  FileText,
  History,
  Map,
  MessageSquareText,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { HistoryItem, HistoryItemType } from "@/lib/dal/history";

const TYPE_LABELS: Record<HistoryItemType, string> = {
  chat: "Q&A Chat",
  resume: "Resume",
  roadmap: "Roadmap",
  cover_letter: "Cover Letter",
};

const TYPE_ICONS: Record<
  HistoryItemType,
  React.ComponentType<{ className?: string }>
> = {
  chat: MessageSquareText,
  resume: FileSearch,
  roadmap: Map,
  cover_letter: FileText,
};

export function HistoryList({
  initialItems,
}: {
  initialItems: HistoryItem[];
}) {
  const [items, setItems] = useState<HistoryItem[]>(initialItems);
  const [filter, setFilter] = useState<HistoryItemType | "all">("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleItems =
    filter === "all" ? items : items.filter((item) => item.type === filter);

  async function handleDelete(item: HistoryItem) {
    setDeletingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/history/${item.type}/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Failed to delete item.");
      }
      setItems((prev) => prev.filter((x) => x.id !== item.id));
    } catch (err) {
      setError((err as Error).message || "Unable to delete item.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["all", "chat", "resume", "roadmap", "cover_letter"] as const).map(
          (tab) => (
            <Button
              key={tab}
              type="button"
              size="sm"
              variant={filter === tab ? "default" : "outline"}
              onClick={() => setFilter(tab)}
            >
              {tab === "all" ? "All" : TYPE_LABELS[tab]}
            </Button>
          )
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {error}
        </div>
      )}

      {visibleItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <History className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              No saved history yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sessions you create in Chat, Resume Analyzer, Roadmap, or Cover
              Letter will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const Icon = TYPE_ICONS[item.type];
            return (
              <Card key={`${item.type}-${item.id}`}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {item.title}
                        </span>
                        <Badge variant="secondary">
                          {TYPE_LABELS[item.type]}
                        </Badge>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.subtitle} ·{" "}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link href={item.href}>
                      <Button variant="outline" size="sm" className="gap-1.5">
                        Open
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item)}
                      aria-label={`Delete ${item.title}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
