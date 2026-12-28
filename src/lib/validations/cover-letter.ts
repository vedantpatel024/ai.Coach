import { z } from "zod";
import { Type } from "@google/genai";

export const coverLetterCreateSchema = z.object({
  jobTitle: z.string().trim().min(2, "Job title is required.").max(120),
  companyName: z.string().trim().max(120).default(""),
  jobDescription: z
    .string()
    .trim()
    .min(20, "Please paste the job description (at least 20 characters).")
    .max(6000),
  userBackground: z.string().trim().max(4000).default(""),
  tone: z
    .enum(["professional", "concise", "enthusiastic"])
    .default("professional"),
});

export const coverLetterUpdateSchema = z.object({
  id: z.string().uuid(),
  draftContent: z.string().trim().min(10).max(10000),
});

export const COVER_LETTER_GEMINI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    draft_content: { type: Type.STRING },
  },
  required: ["draft_content"],
};
