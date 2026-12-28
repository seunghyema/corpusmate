import { Type } from "@google/genai";
import { generate } from "./llm";
import { searchCorpus, compareExpressions, type SearchResult } from "./corpus";

const MAX_STEPS = 4;
// 근거가 "충분"하다고 보는 기준 (코퍼스가 커지면 조정)
const MIN_SUPPORT = 10; // 더 자연스러운 쪽 표현이 최소 이만큼은 나와야 함
const DOMINANCE = 5; // 그리고 반대쪽보다 이 배수 이상 많아야 함

const SYSTEM = `너는 한국인 영어 교사의 채점을 돕는 보조 agent다.
학생이 쓴 영어 문장에서 "문법은 맞을 수 있지만 부자연스러울 수 있는 표현"(연어, 어휘 선택, 전치사, 한국어식 직역)을 최대 3개 고른다.
규칙:
1. 판정하기 전에 반드시 도구로 코퍼스를 확인한다.
2. 검색할 때는 학생 표현을 앞뒤에 다른 단어를 붙이지 말고 그대로 한 번, 대안 표현도 그대로 한 번 검색한다. 필요하면 문맥을 붙여 추가로 검색한다.
3. 검색 결과가 0건이어도 오류로 단정하지 않는다. 근거가 부족하면 verdict를 "uncertain"으로 한다.
4. 코퍼스는 Tatoeba(짧은 일상 문장 위주)이므로 한계가 있다. 도구 결과에 없는 용례나 수치를 절대 지어내지 않는다.
5. teacher_note_ko는 도구 결과가 보여주는 범위(해당 표현 조합)로만 쓴다. "~는 항상/보통 ~한다" 같은 일반 규칙을 단정하지 않고, 빈도 수치도 쓰지 않는다.`;

const tools = [
  {
    functionDeclarations: [
      {
        name: "search_corpus",
        description: "영어 표현이 코퍼스에서 몇 번 쓰였는지와 예문을 돌려준다.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            expression: { type: Type.STRING, description: "검색할 영어 표현 (소문자, 예: make a decision)" },
          },
          required: ["expression"],
        },
      },
      {
        name: "compare_expressions",
        description: "여러 영어 표현의 코퍼스 빈도를 한 번에 비교한다.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            expressions: { type: Type.ARRAY, items: { type: Type.STRING }, description: "비교할 표현들" },
          },
          required: ["expressions"],
        },
      },
    ],
  },
];

const FINAL_PROMPT = `지금까지의 도구 결과를 바탕으로 최종 결과를 JSON으로만 출력해라. 형식:
{"items":[{"original":"학생 표현(문장에 나온 그대로)","type":"collocation|word_choice|preposition|korean_calque|other","verdict":"natural|awkward|uncertain","suggestion":"대안 표현 또는 빈 문자열","teacher_note_ko":"교사가 학생 피드백에 쓸 수 있는 한국어 설명 1~2문장"}]}`;

type TraceEntry = { tool: string; args: any; result: any };
type Verdict = "natural" | "awkward" | "uncertain";

function runTool(name: string, args: any) {
  if (name === "search_corpus") return searchCorpus(String(args?.expression ?? ""), 3);
  if (name === "compare_expressions") return compareExpressions(args?.expressions ?? []);
  return { error: `unknown tool: ${name}` };
}

function collectResults(trace: TraceEntry[]): SearchResult[] {
  const out: SearchResult[] = [];
  for (const t of trace) {
    if (Array.isArray(t.result)) out.push(...t.result);
    else if (t.result && typeof t.result.count === "number") out.push(t.result);
  }
  return out;
}

// 표현을 포함하는 검색 결과 중 가장 짧은(원형에 가까운) 것을 고른다
function pickEvidence(results: SearchResult[], phrase: string): SearchResult | null {
  const p = phrase.trim().toLowerCase();
  if (!p) return null;
  const matches = results.filter((r) => r.expression.toLowerCase().includes(p));
  if (matches.length === 0) return null;
  return matches.sort((a, b) => a.expression.length - b.expression.length)[0];
}

function decideConfidence(
  verdict: Verdict,
  orig: SearchResult | null,
  alt: SearchResult | null
): "sufficient" | "insufficient" {
  if (verdict === "awkward") {
    if (orig && alt && alt.count >= MIN_SUPPORT && alt.count >= DOMINANCE * orig.count) return "sufficient";
  }
  if (verdict === "natural") {
    if (orig && orig.count >= MIN_SUPPORT) return "sufficient";
  }
  return "insufficient";
}

export async function analyze(text: string) {
  const contents: any[] = [{ role: "user", parts: [{ text: `학생 문장:\n${text}` }] }];
  const trace: TraceEntry[] = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await generate({ contents, config: { systemInstruction: SYSTEM, tools } });
    const modelContent = res.candidates?.[0]?.content;
    if (modelContent) contents.push(modelContent);

    const calls = res.functionCalls;
    if (!calls || calls.length === 0) break;

    const parts = calls.map((call) => {
      const result = runTool(call.name ?? "", call.args);
      trace.push({ tool: call.name ?? "", args: call.args, result });
      return { functionResponse: { name: call.name, response: { result } } };
    });
    contents.push({ role: "user", parts });
  }

  const last = contents[contents.length - 1];
  if (last.role === "user") last.parts.push({ text: FINAL_PROMPT });
  else contents.push({ role: "user", parts: [{ text: FINAL_PROMPT }] });

  const final = await generate({
    contents,
    config: { systemInstruction: SYSTEM, responseMimeType: "application/json" },
  });

  let rawItems: any[] = [];
  try {
    const cleaned = (final.text ?? "").replace(/```json|```/g, "").trim();
    rawItems = JSON.parse(cleaned).items ?? [];
  } catch {
    rawItems = [];
  }

  const results = collectResults(trace);
  const items = rawItems.map((raw) => {
    const orig = pickEvidence(results, raw.original ?? "");
    const alt = pickEvidence(results, raw.suggestion ?? "");
    const llmVerdict = (raw.verdict ?? "uncertain") as Verdict;
    const confidence = decideConfidence(llmVerdict, orig, alt);
    const verdict: Verdict = confidence === "sufficient" ? llmVerdict : "uncertain";
    return {
      ...raw,
      llm_verdict: llmVerdict,
      verdict,
      confidence,
      evidence: { original: orig, suggestion: alt },
    };
  });

  return { items, trace };
}