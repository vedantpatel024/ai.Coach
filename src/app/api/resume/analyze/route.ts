import { NextResponse } from "next/server";
import { ThinkingLevel } from "@google/genai";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { AIConfigError, getGeminiClient, getGeminiModel } from "@/lib/ai/client";
import { RESUME_ANALYZER_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import {
  extractResumeTextFromPdf,
  PdfValidationError,
  validatePdfBuffer,
} from "@/lib/pdf/extract";
import {
  checkUserRateLimit,
  recordAiUsageEvent,
} from "@/lib/security/rate-limit";
import {
  RESUME_GEMINI_SCHEMA,
  resumeAnalysisOutputSchema,
} from "@/lib/validations/resume";

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const targetRole = String(formData.get("targetRole") ?? "")
    .trim()
    .slice(0, 120);
  const consent = String(formData.get("consent") ?? "") === "true";

  if (!consent) {
    return NextResponse.json(
      { error: "Please confirm the privacy notice before analyzing." },
      { status: 400 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a PDF resume file." },
      { status: 400 }
    );
  }

  const model = getGeminiModel();
  const rate = await checkUserRateLimit(auth.supabase, auth.user.id);
  if (!rate.allowed) {
    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "resume",
      model,
      status: "rate_limited",
      latencyMs: 0,
    });
    return NextResponse.json(
      { error: "Rate limit reached. Please wait before analyzing another resume." },
      { status: 429 }
    );
  }

  const startTime = Date.now();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    validatePdfBuffer(bytes, file.name, file.type);
    const { text: extractedText, totalPages } =
      await extractResumeTextFromPdf(bytes);

    const storagePath = `${auth.user.id}/${crypto.randomUUID()}.pdf`;
    const { error: uploadErr } = await auth.supabase.storage
      .from("resumes")
      .upload(storagePath, bytes, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(`Storage upload failed: ${uploadErr.message}`);
    }

    const { data: resumeRow, error: resumeErr } = await auth.supabase
      .from("resumes")
      .insert({
        user_id: auth.user.id,
        storage_path: storagePath,
        original_filename: file.name.slice(0, 160),
        file_size_bytes: bytes.byteLength,
        page_count: totalPages,
        status: "uploaded",
      })
      .select("*")
      .single();

    if (resumeErr || !resumeRow) {
      await auth.supabase.storage.from("resumes").remove([storagePath]);
      throw new Error(resumeErr?.message ?? "Failed to save resume metadata.");
    }

    const ai = getGeminiClient();
    const prompt = `Target Role: ${targetRole || "General Software / Tech Career"}

<untrusted_resume>
${extractedText}
</untrusted_resume>`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: RESUME_ANALYZER_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: RESUME_GEMINI_SCHEMA,
        maxOutputTokens: 1800,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        abortSignal: AbortSignal.timeout(25000),
      },
    });

    const rawText = response.text ?? "";
    const parsedJson = JSON.parse(rawText);
    const validated = resumeAnalysisOutputSchema.parse(parsedJson);

    const { data: analysisRow, error: analysisErr } = await auth.supabase
      .from("resume_analyses")
      .insert({
        user_id: auth.user.id,
        resume_id: resumeRow.id,
        target_role: targetRole,
        rubric_version: "v1",
        overall_score: validated.overall_score,
        summary: validated.summary,
        section_scores: validated.section_scores,
        strengths: validated.strengths,
        improvements: validated.improvements,
        suggested_edits: validated.suggested_edits,
      })
      .select("*")
      .single();

    if (analysisErr || !analysisRow) {
      throw new Error(analysisErr?.message ?? "Failed to save analysis.");
    }

    await auth.supabase
      .from("resumes")
      .update({ status: "analyzed" })
      .eq("id", resumeRow.id)
      .eq("user_id", auth.user.id);

    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "resume",
      model,
      status: "success",
      latencyMs: Date.now() - startTime,
    });

    return NextResponse.json({
      analysis: analysisRow,
      resume: resumeRow,
    });
  } catch (err) {
    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "resume",
      model,
      status: "error",
      latencyMs: Date.now() - startTime,
    });

    if (err instanceof PdfValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof AIConfigError) {
      return NextResponse.json(
        {
          error:
            "Gemini API key is not configured yet. Please add GEMINI_API_KEY in .env.local.",
        },
        { status: 503 }
      );
    }

    console.error("Resume analyze error:", err);
    return NextResponse.json(
      { error: "Unable to analyze resume right now. Please try again." },
      { status: 500 }
    );
  }
}
