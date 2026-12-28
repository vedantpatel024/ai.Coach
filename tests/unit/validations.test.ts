import { describe, expect, it } from "vitest";
import { validatePdfBuffer, MAX_PDF_BYTES } from "@/lib/pdf/extract";
import { chatRequestSchema } from "@/lib/validations/chat";
import { coverLetterCreateSchema } from "@/lib/validations/cover-letter";
import { profileSchema } from "@/lib/validations/profile";
import { resumeAnalysisOutputSchema } from "@/lib/validations/resume";
import { roadmapCreateSchema } from "@/lib/validations/roadmap";

describe("PDF validation", () => {
  it("accepts a valid PDF signature within size limit", () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e]);
    expect(() =>
      validatePdfBuffer(bytes, "resume.pdf", "application/pdf")
    ).not.toThrow();
  });

  it("rejects non-PDF extension or invalid magic bytes", () => {
    const fakeBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03]);
    expect(() =>
      validatePdfBuffer(fakeBytes, "malware.exe", "application/pdf")
    ).toThrow(/\.pdf/);
    expect(() =>
      validatePdfBuffer(fakeBytes, "fake.pdf", "application/pdf")
    ).toThrow(/valid PDF signature/);
  });

  it("rejects oversized PDFs", () => {
    const huge = new Uint8Array(MAX_PDF_BYTES + 1);
    huge[0] = 0x25;
    huge[1] = 0x50;
    huge[2] = 0x44;
    huge[3] = 0x46;
    huge[4] = 0x2d;
    expect(() =>
      validatePdfBuffer(huge, "big.pdf", "application/pdf")
    ).toThrow(/5 MB/);
  });
});

describe("Zod input & AI output schemas", () => {
  it("validates chat requests", () => {
    expect(chatRequestSchema.safeParse({ message: "Hello" }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ message: "   " }).success).toBe(false);
  });

  it("validates profile inputs", () => {
    const res = profileSchema.safeParse({
      display_name: "Aarav",
      experience_level: "mid",
      skills: ["React", "TypeScript"],
      weekly_hours: 12,
    });
    expect(res.success).toBe(true);
  });

  it("validates roadmap and cover letter inputs", () => {
    expect(
      roadmapCreateSchema.safeParse({ targetRole: "Backend Engineer" }).success
    ).toBe(true);
    expect(
      coverLetterCreateSchema.safeParse({
        jobTitle: "Frontend Developer",
        jobDescription: "Build accessible React and Next.js interfaces.",
      }).success
    ).toBe(true);
  });

  it("rejects malformed resume AI output", () => {
    expect(
      resumeAnalysisOutputSchema.safeParse({ overall_score: 150 }).success
    ).toBe(false);
  });
});
