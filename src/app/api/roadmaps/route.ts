import { NextResponse } from "next/server";
import { ThinkingLevel } from "@google/genai";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { AIConfigError, getGeminiClient, getGeminiModel } from "@/lib/ai/client";
import { ROADMAP_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import {
  checkUserRateLimit,
  recordAiUsageEvent,
} from "@/lib/security/rate-limit";
import {
  ROADMAP_GEMINI_SCHEMA,
  roadmapAiOutputSchema,
  roadmapCreateSchema,
  roadmapToggleSchema,
} from "@/lib/validations/roadmap";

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

  const parsed = roadmapCreateSchema.safeParse(body);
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
      feature: "roadmap",
      model,
      status: "rate_limited",
      latencyMs: 0,
    });
    return NextResponse.json(
      { error: "Rate limit reached. Please wait before generating another roadmap." },
      { status: 429 }
    );
  }

  const startTime = Date.now();
  try {
    const ai = getGeminiClient();
    const { targetRole, currentSkills, experienceLevel, region, weeklyHours } =
      parsed.data;

    const prompt = `Build a realistic career learning roadmap:
- Target Role: ${targetRole}
- Current Skills: ${currentSkills || "Beginner / Starting fresh"}
- Experience Level: ${experienceLevel}
- Preferred Region: ${region}
- Weekly Learning Time: ${weeklyHours} hours/week`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: ROADMAP_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: ROADMAP_GEMINI_SCHEMA,
        maxOutputTokens: 2000,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        abortSignal: AbortSignal.timeout(25000),
      },
    });

    const validated = roadmapAiOutputSchema.parse(
      JSON.parse(response.text ?? "")
    );

    const milestonesWithProgress = validated.milestones.map((m, idx) => ({
      ...m,
      id: m.id || `m-${idx + 1}`,
      completed: false,
    }));

    const { data: saved, error: saveErr } = await auth.supabase
      .from("roadmaps")
      .insert({
        user_id: auth.user.id,
        title: validated.title,
        description: validated.description,
        duration_label: validated.duration_label,
        target_role: targetRole,
        region,
        experience_level: experienceLevel,
        weekly_hours: weeklyHours,
        input_snapshot: parsed.data,
        milestones: milestonesWithProgress,
      })
      .select("*")
      .single();

    if (saveErr || !saved) {
      throw new Error(saveErr?.message ?? "Failed to save roadmap.");
    }

    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "roadmap",
      model,
      status: "success",
      latencyMs: Date.now() - startTime,
    });

    return NextResponse.json({ roadmap: saved });
  } catch (err) {
    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "roadmap",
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

    console.error("Roadmap POST error:", err);
    return NextResponse.json(
      { error: "Unable to generate roadmap right now. Please try again." },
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

  const parsed = roadmapToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("roadmaps")
    .select("*")
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Roadmap not found." }, { status: 404 });
  }

  const updatedMilestones = (
    existing.milestones as Array<{ id: string; completed?: boolean }>
  ).map((m) =>
    m.id === parsed.data.milestoneId
      ? { ...m, completed: parsed.data.completed }
      : m
  );

  const { data: updated, error: updateErr } = await auth.supabase
    .from("roadmaps")
    .update({ milestones: updatedMilestones })
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (updateErr || !updated) {
    return NextResponse.json(
      { error: "Failed to update milestone progress." },
      { status: 500 }
    );
  }

  return NextResponse.json({ roadmap: updated });
}
