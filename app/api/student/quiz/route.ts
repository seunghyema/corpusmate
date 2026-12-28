import { NextResponse } from "next/server";
import { getCache, setCache } from "../../../../lib/cache";
import { generate } from "../../../../lib/llm";
import {
  isPhrase,
  makeCloze,
  pickQuizSentences,
  shuffle,
  verifiedDistractors,
  type Level,
  type QuizItem,
} from "../../../../lib/student";

const SYSTEM = `너는 코퍼스 빈칸 문제의 보조 자료를 만든다.
규칙:
1. 정답과 용례는 이미 주어져 있다. 새 예문을 만들지 않는다.
2. 오답 후보는 영어 단어만 제안한다.
3. 힌트와 해설은 제시된 문장 범위에서만 쓴다.
4. JSON만 출력한다.`;

export async function POST(req: Request) {
  const body = await req.json();
  const expression = String(body?.expression ?? "").trim();
  const level = (body?.level === "middle" ? "middle" : "high") as Level;
  if (!expression) {
    return NextResponse.json({ error: "expression is required" }, { status: 400 });
  }
  if (!isPhrase(expression)) {
    return NextResponse.json({ items: [], reason: "single-word" });
  }

  const cacheKey = JSON.stringify({ expression, level });
  const cached = getCache<{ items: QuizItem[] }>(cacheKey);
  if (cached) return NextResponse.json({ ...cached, cached: true });

  const sentences = pickQuizSentences(expression, level, 3);
  if (sentences.length === 0) {
    return NextResponse.json({ items: [], reason: "no-sentence" });
  }

  try {
    const res = await generate({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `표현: ${expression}
문장:
${sentences.map((s, i) => `${i + 1}. ${s.text}`).join("\n")}
형식: {"distractors":["do","have","give"],"hints":["용례를 다시 보세요.","빈칸 뒤에 오는 말을 보세요.","이 문장에서는 어떤 동사가 쓰였는지 확인하세요."],"explanation":"이 문장에서 관찰되는 쓰임 2문장"}`,
            },
          ],
        },
      ],
      config: { systemInstruction: SYSTEM, responseMimeType: "application/json" },
    });

    let parsed: { distractors?: string[]; hints?: string[]; explanation?: string } = {};
    try {
      parsed = JSON.parse((res.text ?? "").replace(/```json|```/g, "").trim());
    } catch {
      parsed = {};
    }

    const items: QuizItem[] = [];
    for (const sentence of sentences) {
      const cloze = makeCloze(sentence.text, expression);
      if (!cloze) continue;
      const distractors = verifiedDistractors(expression, cloze.rest, parsed.distractors ?? ["do", "have", "give"]);
      if (distractors.length === 0) continue;
      items.push({
        id: `${sentence.id}-${cloze.answer}`,
        sentenceId: sentence.id,
        prompt: cloze.prompt,
        answer: cloze.answer,
        choices: shuffle([cloze.answer, ...distractors.map((d) => d.word)]),
        hints: parsed.hints?.slice(0, 3) ?? [
          "위에서 본 용례를 다시 살펴보세요.",
          "빈칸 바로 뒤에 오는 말을 확인해 보세요.",
          `이 문장에서는 '${cloze.answer}'가 쓰였습니다.`,
        ],
        explanation:
          parsed.explanation ??
          `이 문장에서는 '${expression}'가 쓰였습니다. 출처는 Tatoeba ${sentence.id}입니다.`,
        source: `Tatoeba ${sentence.id}`,
      });
    }

    const payload = { items, cached: false };
    setCache(cacheKey, payload);
    return NextResponse.json(payload);
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}
