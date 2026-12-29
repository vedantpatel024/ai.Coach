"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface CoverLetterRecord {
  id: string;
  job_title: string;
  company_name: string;
  job_description: string;
  tone: string;
  draft_content: string;
  created_at: string;
}

export function CoverLetterWorkspace({
  initialLetters,
}: {
  initialLetters: CoverLetterRecord[];
}) {
  const [letters, setLetters] = useState<CoverLetterRecord[]>(initialLetters);
  const [active, setActive] = useState<CoverLetterRecord | null>(
    initialLetters[0] ?? null
  );
  const [draft, setDraft] = useState(initialLetters[0]?.draft_content ?? "");

  const [jobTitle, setJobTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [userBackground, setUserBackground] = useState("");
  const [tone, setTone] = useState("professional");

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/cover-letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle,
          companyName,
          jobDescription,
          userBackground,
          tone,
        }),
      });

      const data = (await res.json()) as {
        coverLetter?: CoverLetterRecord;
        error?: string;
      };
      if (!res.ok || !data.coverLetter) {
        throw new Error(data.error ?? "Failed to generate cover letter.");
      }

      setLetters((prev) => [data.coverLetter!, ...prev]);
      setActive(data.coverLetter);
      setDraft(data.coverLetter.draft_content);
      setMessage("Draft generated strictly from your profile and inputs.");
    } catch (err) {
      setError((err as Error).message || "Unable to generate cover letter.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveEdits() {
    if (!active) return;
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/cover-letters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: active.id, draftContent: draft }),
      });
      const data = (await res.json()) as {
        coverLetter?: CoverLetterRecord;
        error?: string;
      };
      if (!res.ok || !data.coverLetter) {
        throw new Error(data.error ?? "Failed to save edits.");
      }
      setActive(data.coverLetter);
      setLetters((prev) =>
        prev.map((l) => (l.id === data.coverLetter!.id ? data.coverLetter! : l))
      );
      setMessage("Edits saved.");
    } catch (err) {
      setError((err as Error).message || "Failed to save edits.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    if (!draft) return;
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!draft) return;
    const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(active?.job_title || "cover-letter").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4.5 w-4.5 text-primary" />
              Cover Letter Details
            </CardTitle>
            <CardDescription className="text-xs">
              Grounded strictly in your Profile and the facts you enter below.
              Never invents qualifications.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="cl-title">Job Title</Label>
                <Input
                  id="cl-title"
                  required
                  placeholder="e.g., Frontend Engineer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cl-company">Company Name (optional)</Label>
                <Input
                  id="cl-company"
                  placeholder="e.g., Acme Tech"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cl-tone">Tone</Label>
                <select
                  id="cl-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="professional">Professional</option>
                  <option value="concise">Concise</option>
                  <option value="enthusiastic">Enthusiastic</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cl-bg">
                  Your Relevant Experience / Highlights
                </Label>
                <Textarea
                  id="cl-bg"
                  rows={3}
                  placeholder="List real projects, roles, or achievements you want highlighted..."
                  value={userBackground}
                  onChange={(e) => setUserBackground(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cl-jd">Job Description</Label>
                <Textarea
                  id="cl-jd"
                  required
                  rows={4}
                  placeholder="Paste the job description here..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive"
                >
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={generating}>
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Drafting Cover Letter...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Draft
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {letters.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">
                Saved Drafts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {letters.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setActive(l);
                    setDraft(l.draft_content);
                    setMessage(null);
                  }}
                  className={`w-full truncate rounded-lg border px-3 py-2 text-left text-xs font-medium ${
                    active?.id === l.id
                      ? "border-primary/40 bg-accent text-accent-foreground"
                      : "border-border hover:bg-secondary"
                  }`}
                >
                  {l.job_title}
                  {l.company_name ? ` · ${l.company_name}` : ""}
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Editable Draft Panel */}
      <Card className="flex flex-col">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border">
          <div>
            <CardTitle className="text-base">
              {active
                ? `${active.job_title}${active.company_name ? ` — ${active.company_name}` : ""}`
                : "Editable Draft"}
            </CardTitle>
            <CardDescription className="text-xs">
              Review and customize every line before sending.
            </CardDescription>
          </div>
          {active && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleCopy}>
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" />
                Export .txt
              </Button>
              <Button
                size="sm"
                onClick={handleSaveEdits}
                disabled={saving || !draft.trim()}
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="flex-1 p-4 sm:p-5">
          {message && (
            <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {message}
            </div>
          )}
          {generating ? (
            <div className="space-y-3 animate-pulse py-4" aria-busy="true">
              <div className="h-4 w-48 rounded bg-secondary" />
              <div className="h-3 w-full rounded bg-secondary/70" />
              <div className="h-3 w-11/12 rounded bg-secondary/70" />
              <div className="h-3 w-full rounded bg-secondary/70" />
              <div className="h-3 w-4/5 rounded bg-secondary/70" />
              <div className="h-3 w-full rounded bg-secondary/70" />
              <div className="h-3 w-3/4 rounded bg-secondary/70" />
            </div>
          ) : !active ? (
            <div className="flex h-80 items-center justify-center text-center text-xs text-muted-foreground">
              Fill in the job details on the left and click Generate Draft.
            </div>
          ) : (
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={18}
              className="min-h-[420px] font-sans text-sm leading-relaxed"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
