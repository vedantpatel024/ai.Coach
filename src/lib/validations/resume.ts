import { z } from "zod";
import { Type } from "@google/genai";

export const resumeSectionScoreSchema = z.object({
  section: z.string().min(1),
  score: z.number().int().min(0).max(100),
  feedback: z.string().min(1),
});

export const resumeSuggestedEditSchema = z.object({
  area: z.string().min(1),
  suggestion: z.string().min(1),
});

export const resumeAnalysisOutputSchema = z.object({
  overall_score: z.number().int().min(0).max(100),
  summary: z.string().min(1),
  section_scores: z.array(resumeSectionScoreSchema).min(1).max(6),
  strengths: z.array(z.string().min(1)).min(1).max(8),
  improvements: z.array(z.string().min(1)).min(1).max(8),
  suggested_edits: z.array(resumeSuggestedEditSchema).min(1).max(8),
});

export type ResumeAnalysisOutput = z.infer<typeof resumeAnalysisOutputSchema>;

export const RESUME_GEMINI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overall_score: { type: Type.INTEGER },
    summary: { type: Type.STRING },
    section_scores: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          section: { type: Type.STRING },
          score: { type: Type.INTEGER },
          feedback: { type: Type.STRING },
        },
        required: ["section", "score", "feedback"],
      },
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    improvements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    suggested_edits: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          area: { type: Type.STRING },
          suggestion: { type: Type.STRING },
        },
        required: ["area", "suggestion"],
      },
    },
  },
  required: [
    "overall_score",
    "summary",
    "section_scores",
    "strengths",
    "improvements",
    "suggested_edits",
  ],
};
