import { GoogleGenAI } from "@google/genai";

export class AIConfigError extends Error {
  constructor(message = "GEMINI_API_KEY is not configured on the server.") {
    super(message);
    this.name = "AIConfigError";
  }
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-helium";
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    throw new AIConfigError();
  }
  return new GoogleGenAI({ apiKey });
}
