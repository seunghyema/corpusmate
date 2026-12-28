import { NextResponse } from "next/server";
import { getCache, setCache } from "../../../../lib/cache";
import { generate } from "../../../../lib/llm";
import { compareForStudent, type Level } from "../../../../lib/student";

const SYSTEM = `너는 중고등학생의 코퍼스 학습을 돕는 조력자다.
규칙:
1. 제공된 용례와 건수만 근거로 사용한다. 예문을 새로 지어내지 않는다.
2. 설명은 제시된 용례에서 관찰되는 범위로만 쓰고, 항상/반드시/일반적으로 같은 단정을 하지 않는다.
3. 학생 가설이 빗나가도 혼내지 말고, 어느 용례를 다시 보면 좋은지 안내한다.
4. 빈도 숫자는 쓰지 않는다. 숫자는 화면이 따로 보여 준다.
5. 학습과 무관한 요청에는 답하지 않는다.
6. 한국어로 답하고, JSON만 출력한다.`;

export async function POST(req: Request) {
  const body = await req.json();
  const expression = String(body?.expression ?? "").trim();
  const hypothesis = String(body?.hypothesis ?? "").trim();
  const compareWith = String(body?.compareWith ?? "").trim();
  const level = (body?.level === "middle" ? "middle" : "high") as Level;
  const examples = Array.isArray(body?.examples) ? body.examples.map(String) : [];

  if (!expression || examples.length === 0) {
    return NextResponse.json({ error: "expression and examples are required" }, { status: 400 });
  }

  const cacheKey = JSON.stringify({ expression, hypothesis, compareWith, level, examples });
  const cached = getCache<unknown>(cacheKey);
  if (cached) return NextResponse.json({ ...(cached as object), cached: true });

  const comparison = compareWith ? compareForStudent([expression, compareWith]) : [];
  const style =
    level === "middle"
      ? "중학생이 이해할 수 있는 짧은 문장과 쉬운 말로 써라."
      : "고등학생이 읽을 수 있는 분명한 말로 써라.";

  try {
    const res = await generate({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${style}
표현: ${expression}
학생 가설: ${hypothesis || "(없음)"}
용례:
${examples.map((ex: string, i: number) => `${i + 1}. ${ex}`).join("\n")}
비교 표현: ${compareWith || "(없음)"}
형식: {"comment":"가설 확인 또는 일반 설명 3~5문장","watch":"다시 보면 좋은 용례 포인트 1문장"}`,
            },
          ],
        },
      ],
      config: { systemInstruction: SYSTEM, responseMimeType: "application/json" },
    });

    let parsed = { comment: "", watch: "" };
    try {
      parsed = JSON.parse((res.text ?? "").replace(/```json|```/g, "").trim());
    } catch {
      parsed = { comment: "제시된 용례를 다시 살펴보면 공통된 쓰임을 확인할 수 있습니다.", watch: "" };
    }

    const payload = { ...parsed, comparison, cached: false };
    setCache(cacheKey, payload);
    return NextResponse.json(payload);
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}
