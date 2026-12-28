import { GoogleGenAI } from "@google/genai";

const candidates = [
  "gemini-2.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
];

async function main() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  for (const model of candidates) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: "Reply with the single word: ok",
      });
      console.log(`OK    ${model}: ${res.text?.trim()}`);
    } catch (e: any) {
      console.log(`FAIL  ${model}: ${String(e?.message ?? e).slice(0, 150)}`);
    }
  }
}

main();