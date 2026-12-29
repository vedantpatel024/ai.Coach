import { NextResponse } from "next/server";
import { ThinkingLevel } from "@google/genai";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import {
  appendMessage,
  createConversation,
  getConversationMessages,
  listConversations,
} from "@/lib/dal/chat";
import { getUserProfile } from "@/lib/dal/profile";
import { AIConfigError, getGeminiClient, getGeminiModel } from "@/lib/ai/client";
import { CAREER_CHAT_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import {
  checkUserRateLimit,
  recordAiUsageEvent,
} from "@/lib/security/rate-limit";
import { chatRequestSchema } from "@/lib/validations/chat";

export async function GET(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");

  try {
    if (conversationId) {
      const messages = await getConversationMessages(
        auth.supabase,
        auth.user.id,
        conversationId
      );
      return NextResponse.json({ messages });
    }
    const conversations = await listConversations(auth.supabase, auth.user.id);
    return NextResponse.json({ conversations });
  } catch (err) {
    console.error("Chat GET error:", err);
    return NextResponse.json(
      { error: "Failed to load chat history." },
      { status: 500 }
    );
  }
}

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

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 }
    );
  }

  const model = getGeminiModel();
  const rate = await checkUserRateLimit(auth.supabase, auth.user.id);
  if (!rate.allowed) {
    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "chat",
      model,
      status: "rate_limited",
      latencyMs: 0,
    });
    return NextResponse.json(
      { error: "Rate limit reached. Please wait a few minutes before sending more messages." },
      { status: 429 }
    );
  }

  const startTime = Date.now();
  try {
    const ai = getGeminiClient();

    let conversationId = parsed.data.conversationId;
    const [priorMessages, profile] = await Promise.all([
      conversationId
        ? getConversationMessages(auth.supabase, auth.user.id, conversationId)
        : Promise.resolve([]),
      getUserProfile(),
    ]);

    if (conversationId) {
      const { data: existing } = await auth.supabase
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", auth.user.id)
        .maybeSingle();

      if (!existing) {
        return NextResponse.json(
          { error: "Conversation not found." },
          { status: 404 }
        );
      }
    } else {
      const conv = await createConversation(
        auth.supabase,
        auth.user.id,
        parsed.data.message
      );
      conversationId = conv.id;
    }

    await appendMessage(
      auth.supabase,
      auth.user.id,
      conversationId,
      "user",
      parsed.data.message
    );
    const profileContext = profile
      ? `\n\nUser Profile Context (use only as background, do not invent missing facts):\n- Target Role: ${profile.target_role || "Not specified"}\n- Experience Level: ${profile.experience_level}\n- Skills: ${profile.skills.join(", ") || "Not specified"}\n- Preferred Region: ${profile.preferred_region || "Not specified"}`
      : "";

    const historyText = priorMessages
      .slice(-10)
      .map((m) => `${m.role === "user" ? "User" : "Coach"}: ${m.content}`)
      .join("\n\n");

    const prompt = historyText
      ? `${historyText}\n\nUser: ${parsed.data.message}`
      : parsed.data.message;

    const responseStream = await ai.models.generateContentStream({
      model,
      contents: prompt,
      config: {
        systemInstruction: CAREER_CHAT_SYSTEM_PROMPT + profileContext,
        maxOutputTokens: 1200,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      },
    });

    const encoder = new TextEncoder();
    const activeConversationId = conversationId;

    const stream = new ReadableStream({
      async start(controller) {
        let fullText = "";
        try {
          for await (const chunk of responseStream) {
            if (request.signal.aborted) {
              break;
            }
            const text = chunk.text ?? "";
            if (text) {
              fullText += text;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
              );
            }
          }

          if (fullText.trim()) {
            await appendMessage(
              auth.supabase,
              auth.user.id,
              activeConversationId,
              "assistant",
              fullText
            );
          }

          await recordAiUsageEvent(auth.supabase, {
            userId: auth.user.id,
            feature: "chat",
            model,
            status: "success",
            latencyMs: Date.now() - startTime,
          });

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                done: true,
                conversationId: activeConversationId,
              })}\n\n`
            )
          );
          controller.close();
        } catch (streamErr) {
          console.error("Chat stream error:", streamErr);
          await recordAiUsageEvent(auth.supabase, {
            userId: auth.user.id,
            feature: "chat",
            model,
            status: "error",
            latencyMs: Date.now() - startTime,
          });
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                error: "Response generation interrupted. Please retry.",
              })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    await recordAiUsageEvent(auth.supabase, {
      userId: auth.user.id,
      feature: "chat",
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

    console.error("Chat POST error:", err);
    return NextResponse.json(
      { error: "Unable to generate a response right now. Please try again." },
      { status: 500 }
    );
  }
}
