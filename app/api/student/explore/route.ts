import { NextResponse } from "next/server";
import { searchCorpus } from "../../../../lib/corpus";
import { maxLenFor, toKwic, type Level } from "../../../../lib/student";

export async function POST(req: Request) {
  const body = await req.json();
  const expression = String(body?.expression ?? "").trim();
  const level = (body?.level === "middle" ? "middle" : "high") as Level;
  if (!expression) {
    return NextResponse.json({ error: "expression is required" }, { status: 400 });
  }

  const result = searchCorpus(expression, 5, {
    maxLen: maxLenFor(level),
    preferShort: true,
  });

  return NextResponse.json({
    expression,
    level,
    count: result.count,
    source: result.source,
    insufficient: result.count < 5,
    kwic: toKwic(result.hits, expression),
  });
}
