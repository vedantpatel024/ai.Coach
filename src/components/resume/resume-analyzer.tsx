"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  Loader2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

export interface ResumeAnalysisRecord {
  id: string;
  resume_id: string;
  target_role: string;
  overall_score: number;
  summary: string;
  section_scores: Array<{ section: string; score: number; feedback: string }>;
  strengths: string[];
  improvements: string[];
  suggested_edits: Array<{ area: string; suggestion: string }>;
  created_at: string;
}

export function ResumeAnalyzer({
  initialAnalyses,
}: {
  initialAnalyses: ResumeAnalysisRecord[];
}) {
  const [analyses, setAnalyses] =
    useState<ResumeAnalysisRecord[]>(initialAnalyses);
  const [active, setActive] = useState<ResumeAnalysisRecord | null>(
    initialAnalyses[0] ?? null
  );
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select a PDF resume file.");
      return;
    }
    if (!consent) {
      setError("Please accept the privacy notice before uploading.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("targetRole", targetRole);
      formData.append("consent", String(consent));

      const res = await fetch("/api/resume/analyze", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        analysis?: ResumeAnalysisRecord;
        error?: string;
      };

      if (!res.ok || !data.analysis) {
        throw new Error(data.error ?? "Resume analysis failed.");
      }

      setAnalyses((prev) => [data.analysis!, ...prev]);
      setActive(data.analysis);
      setFile(null);
    } catch (err) {
      setError((err as Error).message || "Unable to analyze resume.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      {/* Left Upload Panel */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSearch className="h-4.5 w-4.5 text-primary" />
              Upload PDF Resume
            </CardTitle>
            <CardDescription className="text-xs">
              PDF only (max 5 MB). Stored in your private folder.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="target-role">Target Role (optional)</Label>
                <Input
                  id="target-role"
                  placeholder="e.g., Full Stack React Developer"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="resume-pdf">Resume PDF</Label>
                <label
                  htmlFor="resume-pdf"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/30 p-5 text-center transition-colors hover:border-primary/50 hover:bg-accent/40"
                >
                  <UploadCloud className="mb-2 h-6 w-6 text-primary" />
                  <span className="text-xs font-medium text-foreground">
                    {file ? file.name : "Click to choose a PDF file"}
                  </span>
                  <span className="mt-1 text-[11px] text-muted-foreground">
                    Text-based PDFs up to 5 MB
                  </span>
                  <input
                    id="resume-pdf"
                    type="file"
                    accept="application/pdf,.pdf"
                    className="sr-only"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-border bg-secondary/20 p-3 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                />
                <span>
                  I understand my PDF is stored privately and its extracted text
                  is sent to Gemini AI for coaching feedback. I can delete it
                  anytime from History.
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing Resume...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Analyze Resume
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {analyses.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Recent Analyses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {analyses.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActive(item)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    active?.id === item.id
                      ? "border-primary/40 bg-accent text-accent-foreground"
                      : "border-border hover:bg-secondary"
                  }`}
                >
                  <span className="truncate font-medium">
                    {item.target_role || "General Resume Review"}
                  </span>
                  <Badge variant="secondary">{item.overall_score}/100</Badge>
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right Analysis Report */}
      <div>
        {loading ? (
          <div className="space-y-4 animate-pulse" aria-busy="true">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-5 w-48 rounded bg-secondary" />
                  <div className="h-3 w-72 rounded bg-secondary/70" />
                </div>
                <div className="h-16 w-16 rounded-2xl bg-secondary" />
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="h-3 w-full rounded bg-secondary/70" />
                <div className="h-3 w-5/6 rounded bg-secondary/70" />
              </CardContent>
            </Card>
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardContent className="space-y-2 p-5">
                    <div className="h-4 w-32 rounded bg-secondary" />
                    <div className="h-3 w-full rounded bg-secondary/70" />
                    <div className="h-3 w-4/5 rounded bg-secondary/70" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : !active ? (
          <Card className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
            <ShieldCheck className="mb-3 h-10 w-10 text-muted-foreground" />
            <h2 className="text-base font-semibold">
              No Resume Analysis Selected
            </h2>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Upload your PDF resume on the left to receive a transparent
              rubric-based score, strengths, improvements, and suggested edits.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">
                    {active.target_role || "Resume Feedback Report"}
                  </CardTitle>
                  <CardDescription className="mt-1 text-xs">
                    Guidance score based on our 4-part rubric (Structure,
                    Impact, Alignment, Completeness) — not an official ATS score
                    or hiring prediction.
                  </CardDescription>
                </div>
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <span className="text-xl font-bold">
                    {active.overall_score}
                  </span>
                  <span className="text-[10px] font-medium">/ 100</span>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-foreground">
                  {active.summary}
                </p>
              </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              {active.section_scores.map((sec) => (
                <Card key={sec.section}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{sec.section}</CardTitle>
                      <Badge>{sec.score}/100</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {sec.feedback}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Strengths
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs text-foreground">
                    {active.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm text-amber-700">
                    <AlertCircle className="h-4 w-4" />
                    Key Improvements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs text-foreground">
                    {active.improvements.map((imp, idx) => (
                      <li key={idx}>{imp}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Suggested Edits</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {active.suggested_edits.map((edit, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-secondary/20 p-3"
                  >
                    <div className="text-xs font-semibold text-foreground">
                      {edit.area}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {edit.suggestion}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
