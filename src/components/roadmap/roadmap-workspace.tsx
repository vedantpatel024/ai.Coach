"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Loader2,
  Map,
  Plus,
  Sparkles,
  Clock,
  FolderGit2,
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
import { Textarea } from "@/components/ui/textarea";

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  skills: string[];
  projectIdea: string;
  estimatedWeeks: number;
  studyTopics: string[];
  completed?: boolean;
}

export interface RoadmapRecord {
  id: string;
  title: string;
  description: string;
  duration_label: string;
  target_role: string;
  region: string;
  experience_level: string;
  weekly_hours: number;
  milestones: RoadmapMilestone[];
  created_at: string;
}

export function RoadmapWorkspace({
  initialRoadmaps,
}: {
  initialRoadmaps: RoadmapRecord[];
}) {
  const [roadmaps, setRoadmaps] = useState<RoadmapRecord[]>(initialRoadmaps);
  const [active, setActive] = useState<RoadmapRecord | null>(
    initialRoadmaps[0] ?? null
  );
  const [showForm, setShowForm] = useState(initialRoadmaps.length === 0);

  const [targetRole, setTargetRole] = useState("");
  const [currentSkills, setCurrentSkills] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("entry");
  const [region, setRegion] = useState("Global / Remote");
  const [weeklyHours, setWeeklyHours] = useState("10");

  const [loading, setLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/roadmaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole,
          currentSkills,
          experienceLevel,
          region,
          weeklyHours: Number(weeklyHours),
        }),
      });
      const data = (await res.json()) as {
        roadmap?: RoadmapRecord;
        error?: string;
      };
      if (!res.ok || !data.roadmap) {
        throw new Error(data.error ?? "Failed to generate roadmap.");
      }

      setRoadmaps((prev) => [data.roadmap!, ...prev]);
      setActive(data.roadmap);
      setShowForm(false);
    } catch (err) {
      setError((err as Error).message || "Unable to generate roadmap.");
    } finally {
      setLoading(false);
    }
  }

  async function toggleMilestone(milestoneId: string, current: boolean) {
    if (!active || togglingId) return;
    setTogglingId(milestoneId);
    try {
      const res = await fetch("/api/roadmaps", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadmapId: active.id,
          milestoneId,
          completed: !current,
        }),
      });
      const data = (await res.json()) as { roadmap?: RoadmapRecord };
      if (res.ok && data.roadmap) {
        setActive(data.roadmap);
        setRoadmaps((prev) =>
          prev.map((r) => (r.id === data.roadmap!.id ? data.roadmap! : r))
        );
      }
    } finally {
      setTogglingId(null);
    }
  }

  const completedCount = active
    ? active.milestones.filter((m) => m.completed).length
    : 0;

  return (
    <div className="space-y-6">
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Map className="h-4.5 w-4.5 text-primary" />
              Generate Career Roadmap
            </CardTitle>
            <CardDescription className="text-xs">
              Enter your target role, current skills, and weekly study time.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleGenerate}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5">
                <Label htmlFor="rm-role">Target Role</Label>
                <Input
                  id="rm-role"
                  required
                  placeholder="e.g., Full Stack React Developer"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rm-level">Experience Level</Label>
                <select
                  id="rm-level"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="entry">Entry / Student</option>
                  <option value="mid">Mid-Level</option>
                  <option value="senior">Senior</option>
                  <option value="lead">Lead / Staff</option>
                  <option value="career_switcher">Career Switcher</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rm-region">Preferred Region</Label>
                <Input
                  id="rm-region"
                  placeholder="e.g., India / Remote"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rm-hours">Weekly Learning Hours</Label>
                <Input
                  id="rm-hours"
                  type="number"
                  min={1}
                  max={80}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="rm-skills">Current Skills</Label>
                <Textarea
                  id="rm-skills"
                  rows={2}
                  placeholder="e.g., HTML, CSS, JavaScript basics, Git"
                  value={currentSkills}
                  onChange={(e) => setCurrentSkills(e.target.value)}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive sm:col-span-2"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2 sm:col-span-2">
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating Roadmap...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate Roadmap
                    </>
                  )}
                </Button>
                {loading && (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr] animate-pulse" aria-busy="true">
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="h-6 w-3/4 rounded bg-secondary" />
              <div className="h-20 w-full rounded-lg bg-secondary/70" />
              <div className="h-4 w-36 rounded bg-secondary" />
              <div className="h-9 w-full rounded-lg bg-secondary" />
            </CardContent>
          </Card>
          <Card className="p-5 sm:p-6">
            <div className="grid gap-5 md:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-40 rounded-xl bg-secondary/70" />
              ))}
            </div>
          </Card>
        </div>
      )}

      {!loading && active && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading && (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr] animate-pulse" aria-busy="true">
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="h-6 w-3/4 rounded bg-secondary" />
              <div className="h-20 w-full rounded-lg bg-secondary/70" />
              <div className="h-4 w-36 rounded bg-secondary" />
              <div className="h-9 w-full rounded-lg bg-secondary" />
            </CardContent>
          </Card>
          <Card className="p-5 sm:p-6">
            <div className="grid gap-5 md:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-40 rounded-xl bg-secondary/70" />
              ))}
            </div>
          </Card>
        </div>
      )}

      {!loading && active && (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* Left Summary Column (matches reference video layout) */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="space-y-3">
                <CardTitle className="text-xl leading-snug">
                  {active.title}
                </CardTitle>
                <div className="rounded-lg border border-border bg-secondary/30 p-3">
                  <div className="text-xs font-semibold text-foreground">
                    Description:
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {active.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Clock className="h-4 w-4" />
                  <span>Duration: {active.duration_label}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  Progress: {completedCount} / {active.milestones.length}{" "}
                  milestones completed
                </div>
                <Button
                  variant="dark"
                  className="w-full gap-1.5"
                  onClick={() => setShowForm(true)}
                >
                  <Plus className="h-4 w-4" />
                  Create Another Roadmap
                </Button>
              </CardHeader>
            </Card>

            {roadmaps.length > 1 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">
                    Saved Roadmaps
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  {roadmaps.map((rm) => (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => {
                        setActive(rm);
                        setShowForm(false);
                      }}
                      className={`w-full truncate rounded-lg border px-3 py-2 text-left text-xs font-medium ${
                        active.id === rm.id
                          ? "border-primary/40 bg-accent text-accent-foreground"
                          : "border-border hover:bg-secondary"
                      }`}
                    >
                      {rm.title}
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Visual Milestone Graph Canvas */}
          <Card className="overflow-hidden bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px] p-5 sm:p-6">
            <div className="grid gap-5 md:grid-cols-2">
              {active.milestones.map((m, index) => (
                <div
                  key={m.id}
                  className={`relative rounded-xl border p-4 shadow-xs transition-colors ${
                    m.completed
                      ? "border-emerald-300 bg-emerald-50/90"
                      : "border-amber-200 bg-amber-50/90"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <Badge variant="outline" className="bg-white/80 text-[10px]">
                        Step {index + 1} · {m.estimatedWeeks}w
                      </Badge>
                      <h3 className="text-sm font-bold text-slate-900">
                        {m.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={togglingId === m.id}
                      onClick={() => toggleMilestone(m.id, Boolean(m.completed))}
                      aria-label={
                        m.completed
                          ? `Mark ${m.title} incomplete`
                          : `Mark ${m.title} complete`
                      }
                      className="shrink-0 text-slate-700 hover:text-primary"
                    >
                      {m.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-400" />
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {m.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {m.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 border border-amber-200/70"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 rounded-lg bg-white/75 p-2.5 text-[11px] text-slate-700">
                    <div className="flex items-center gap-1 font-semibold text-slate-900">
                      <FolderGit2 className="h-3.5 w-3.5 text-primary" />
                      Project:
                    </div>
                    <p className="mt-0.5">{m.projectIdea}</p>
                  </div>

                  <div className="mt-2.5 text-[11px] text-slate-600">
                    <span className="font-semibold">Study topics: </span>
                    {m.studyTopics.join(" · ")}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
