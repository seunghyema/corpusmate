import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
export const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

export async function generate(params: { contents: any[]; config?: any }, retries = 3) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ai.models.generateContent({ model: MODEL, ...params });
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      const retryable = msg.includes("429") || msg.includes("503");
      if (!retryable || attempt >= retries) throw e;
      await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
    }
  }
}