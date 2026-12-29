import { NextResponse } from "next/server";
import { ThinkingLevel } from "@google/genai";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { getUserProfile } from "@/lib/dal/profile";
import { AIConfigError, getGeminiClient, getGeminiModel } from "@/lib/ai/client";
import { COVER_LETTER_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import {
  checkUserRateLimit,
  recordAiUsageEvent,
} from "@/lib/security/rate-limit";
import {
  COVER_LETTER_GEMINI_SCHEMA,
  coverLetterCreateSchema,
  coverLetterUpdateSchema,
} from "@/lib/validations/cover-letter";

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = coverLetterCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const model = getGeminiModel();
  const rate = await checkUserRateLimit(auth.supabase, auth.user.id);
  if (!rate.allowed) {
    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "cover_letter",
      model,
      status: "rate_limited",
      latencyMs: 0,
    });
    return NextResponse.json(
      { error: "Rate limit reached. Please wait before generating another cover letter." },
      { status: 429 }
    );
  }

  const startTime = Date.now();
  try {
    const profile = await getUserProfile();
    const ai = getGeminiClient();

    const { jobTitle, companyName, jobDescription, userBackground, tone } =
      parsed.data;

    const prompt = `Draft a ${tone} cover letter for:
- Job Title: ${jobTitle}
- Company: ${companyName || "Hiring Team"}

User's Verified Profile & Background (ONLY use facts present here):
- Name: ${profile?.display_name || "Applicant"}
- Education: ${profile?.education || "Not provided"}
- Experience Level: ${profile?.experience_level || "Not provided"}
- Skills: ${profile?.skills.join(", ") || "Not provided"}
- Additional Highlights Supplied by User: ${userBackground || "None provided"}

<untrusted_job_description>
${jobDescription}
</untrusted_job_description>`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: COVER_LETTER_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: COVER_LETTER_GEMINI_SCHEMA,
        maxOutputTokens: 1500,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        abortSignal: AbortSignal.timeout(25000),
      },
    });

    const parsedJson = JSON.parse(response.text ?? "") as {
      draft_content?: string;
    };
    const draftContent = parsedJson.draft_content?.trim();
    if (!draftContent) {
      throw new Error("Empty cover letter draft returned.");
    }

    const { data: saved, error: saveErr } = await auth.supabase
      .from("cover_letters")
      .insert({
        user_id: auth.user.id,
        job_title: jobTitle,
        company_name: companyName,
        job_description: jobDescription,
        tone,
        draft_content: draftContent,
      })
      .select("*")
      .single();

    if (saveErr || !saved) {
      throw new Error(saveErr?.message ?? "Failed to save cover letter.");
    }

    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "cover_letter",
      model,
      status: "success",
      latencyMs: Date.now() - startTime,
    });

    return NextResponse.json({ coverLetter: saved });
  } catch (err) {
    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "cover_letter",
      model,
      status: "error",
      latencyMs: Date.now() - startTime,
    });

    if (err instanceof AIConfigError) {
      return NextResponse.json(
        {
          error:
            "Gemini API key is not configured yet. Please add GEMINI_API_KEY in .env.local.",
        },
        { status: 503 }
      );
    }

    console.error("Cover letter POST error:", err);
    return NextResponse.json(
      { error: "Unable to generate cover letter right now. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = coverLetterUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid draft content." }, { status: 400 });
  }

  const { data: updated, error } = await auth.supabase
    .from("cover_letters")
    .update({ draft_content: parsed.data.draftContent })
    .eq("id", parsed.data.id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Failed to save edits." },
      { status: 500 }
    );
  }

  return NextResponse.json({ coverLetter: updated });
}
