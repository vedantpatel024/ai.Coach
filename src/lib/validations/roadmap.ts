import { z } from "zod";
import { Type } from "@google/genai";

export const roadmapCreateSchema = z.object({
  targetRole: z.string().trim().min(2, "Target role is required.").max(120),
  currentSkills: z.string().trim().max(1000).default(""),
  experienceLevel: z
    .enum(["entry", "mid", "senior", "lead", "career_switcher"])
    .default("entry"),
  region: z.string().trim().max(100).default("Global / Remote"),
  weeklyHours: z.coerce.number().int().min(1).max(80).default(10),
});

export const roadmapToggleSchema = z.object({
  roadmapId: z.string().uuid(),
  milestoneId: z.string().min(1),
  completed: z.boolean(),
});

export const milestoneSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1).max(6),
  projectIdea: z.string().min(1),
  estimatedWeeks: z.number().int().min(1).max(52),
  studyTopics: z.array(z.string().min(1)).min(1).max(4),
});

export const roadmapAiOutputSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  duration_label: z.string().min(1),
  milestones: z.array(milestoneSchema).min(4).max(12),
});

export const ROADMAP_GEMINI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    duration_label: { type: Type.STRING },
    milestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          skills: { type: Type.ARRAY, items: { type: Type.STRING } },
          projectIdea: { type: Type.STRING },
          estimatedWeeks: { type: Type.INTEGER },
          studyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          "id",
          "title",
          "description",
          "skills",
          "projectIdea",
          "estimatedWeeks",
          "studyTopics",
        ],
      },
    },
  },
  required: ["title", "description", "duration_label", "milestones"],
};
