import { analyze } from "../lib/agent";

async function main() {
  const result = await analyze("This book is very recommended by my teacher.");
  for (const it of result.items) {
    console.log(it.original, "→", it.suggestion);
    console.log("  LLM 판정:", it.llm_verdict, "/ 최종 판정:", it.verdict, "/ 확신도:", it.confidence);
    console.log("  원문 근거:", it.evidence.original?.expression, it.evidence.original?.count);
    console.log("  대안 근거:", it.evidence.suggestion?.expression, it.evidence.suggestion?.count);
    console.log("  설명:", it.teacher_note_ko);
  }
  console.log("도구 호출 수:", result.trace.length);
}

main();