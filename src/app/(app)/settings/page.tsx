"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Settings, ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SettingsPage() {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDeleteAllData() {
    setLoading(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch("/api/settings/delete-all", { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Failed to clear data.");
      }
      setConfirming(false);
      setMessage(
        "All your chats, resumes, analyses, roadmaps, cover letters, and profile data have been permanently deleted."
      );
    } catch (err) {
      setError((err as Error).message || "Unable to delete data.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/dashboard">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workspace
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Settings &amp; Privacy</CardTitle>
              <CardDescription>
                Data minimization, private resume storage, and full deletion
                controls.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            Your career data is isolated using Supabase Row Level Security
            (RLS). Uploaded PDF resumes are stored in a private per-user folder
            and are never publicly accessible.
          </p>

          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {message}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              {error}
            </div>
          )}

          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
              <ShieldAlert className="h-4 w-4" />
              Delete All Career Data
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Permanently deletes your profile, conversations, uploaded PDFs,
              resume analyses, roadmaps, and cover letters.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!confirming ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirming(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete My Data
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={loading}
                    onClick={handleDeleteAllData}
                  >
                    {loading ? "Deleting..." : "Confirm Permanent Delete"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loading}
                    onClick={() => setConfirming(false)}
                  >
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
