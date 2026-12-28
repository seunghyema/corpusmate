import { NextResponse } from "next/server";
import { getCache, setCache } from "../../../../lib/cache";
import { buildJigsawSets } from "../../../../lib/jigsaw";

export async function POST(req: Request) {
  const body = await req.json();
  const expression = String(body?.expression ?? "").trim();
  if (!expression) {
    return NextResponse.json({ error: "expression is required" }, { status: 400 });
  }

  const cacheKey = `jigsaw:v2:${expression.toLowerCase()}`;
  const cached = getCache<unknown>(cacheKey);
  if (cached) return NextResponse.json({ ...(cached as object), cached: true });

  const built = buildJigsawSets(expression);
  const guide =
    "각 모둠원이 한 세트를 맡아 공통점을 찾은 뒤, 원래 모둠으로 돌아와 발견한 규칙을 합칩니다. 카드의 문장은 교사가 검토한 뒤 사용합니다.";

  const payload = { expression, ...built, guide, cached: false };
  setCache(cacheKey, payload);
  return NextResponse.json(payload);
}
