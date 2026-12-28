"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Trash2 } from "lucide-react";
import {
  EXPERIENCE_LEVELS,
  type UserProfile,
} from "@/lib/validations/profile";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const EXPERIENCE_LABELS: Record<(typeof EXPERIENCE_LEVELS)[number], string> = {
  student: "Student / Intern",
  entry: "Entry Level (0–2 yrs)",
  mid: "Mid Level (2–5 yrs)",
  senior: "Senior (5+ yrs)",
  lead: "Lead / Staff / Manager",
  career_switcher: "Career Switcher",
};

export function ProfileForm({
  initialProfile,
}: {
  initialProfile: UserProfile;
}) {
  const [displayName, setDisplayName] = useState(initialProfile.display_name);
  const [education, setEducation] = useState(initialProfile.education);
  const [experienceLevel, setExperienceLevel] = useState(
    initialProfile.experience_level
  );
  const [skillsText, setSkillsText] = useState(
    initialProfile.skills.join(", ")
  );
  const [targetRole, setTargetRole] = useState(initialProfile.target_role);
  const [preferredRegion, setPreferredRegion] = useState(
    initialProfile.preferred_region
  );
  const [weeklyHours, setWeeklyHours] = useState(
    String(initialProfile.weekly_hours)
  );
  const [careerGoals, setCareerGoals] = useState(initialProfile.career_goals);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: displayName,
          education,
          experience_level: experienceLevel,
          skills,
          target_role: targetRole,
          preferred_region: preferredRegion,
          weekly_hours: Number(weeklyHours) || 10,
          career_goals: careerGoals,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save profile.");
        return;
      }

      setSaved(true);
    } catch {
      setError("Network error while saving profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetProfile() {
    setDeleting(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) {
        setError("Failed to delete profile details.");
        return;
      }
      setDisplayName("");
      setEducation("");
      setExperienceLevel("entry");
      setSkillsText("");
      setTargetRole("");
      setPreferredRegion("");
      setWeeklyHours("10");
      setCareerGoals("");
      setSaved(true);
    } catch {
      setError("Network error while deleting profile.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Career Profile &amp; Onboarding</CardTitle>
        <CardDescription>
          Your profile helps personalize AI Career Q&amp;A, Roadmaps, and Cover
          Letters. We never invent qualifications outside what you enter here.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSave}>
        <CardContent className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {error}
            </div>
          )}

          {saved && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Profile updated successfully.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="displayName">Full Name *</Label>
              <Input
                id="displayName"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="targetRole">Target Role</Label>
              <Input
                id="targetRole"
                maxLength={120}
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full Stack React Developer"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="experienceLevel">Experience Level</Label>
              <select
                id="experienceLevel"
                value={experienceLevel}
                onChange={(e) =>
                  setExperienceLevel(
                    e.target.value as (typeof EXPERIENCE_LEVELS)[number]
                  )
                }
                className="flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {EXPERIENCE_LABELS[lvl]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="preferredRegion">Preferred Region</Label>
              <Input
                id="preferredRegion"
                maxLength={100}
                value={preferredRegion}
                onChange={(e) => setPreferredRegion(e.target.value)}
                placeholder="e.g. India, Remote, US, Europe"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="education">Education</Label>
              <Input
                id="education"
                maxLength={200}
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="e.g. B.Tech Computer Science"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="weeklyHours">Weekly Learning Hours</Label>
              <Input
                id="weeklyHours"
                type="number"
                min={1}
                max={80}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="skills">Current Skills (comma-separated)</Label>
            <Input
              id="skills"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="e.g. TypeScript, React, Next.js, SQL, Git"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="careerGoals">Career Goals</Label>
            <Textarea
              id="careerGoals"
              maxLength={1000}
              value={careerGoals}
              onChange={(e) => setCareerGoals(e.target.value)}
              placeholder="Describe what kind of role or transition you are aiming for..."
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetProfile}
            disabled={deleting || saving}
            className="text-destructive hover:bg-destructive/10"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Clear Profile Data
          </Button>

          <Button type="submit" disabled={saving || deleting}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Profile
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
