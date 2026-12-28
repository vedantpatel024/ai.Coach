import { z } from "zod";

export const EXPERIENCE_LEVELS = [
  "student",
  "entry",
  "mid",
  "senior",
  "lead",
  "career_switcher",
] as const;

export const profileSchema = z.object({
  display_name: z.string().trim().min(1, "Name is required").max(80),
  education: z.string().trim().max(200).default(""),
  experience_level: z.enum(EXPERIENCE_LEVELS).default("entry"),
  skills: z
    .array(z.string().trim().min(1).max(40))
    .max(30, "Maximum 30 skills allowed")
    .default([]),
  target_role: z.string().trim().max(120).default(""),
  preferred_region: z.string().trim().max(100).default(""),
  weekly_hours: z.coerce.number().int().min(1).max(80).default(10),
  career_goals: z.string().trim().max(1000).default(""),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export interface UserProfile extends ProfileInput {
  user_id: string;
  created_at?: string;
  updated_at?: string;
}
