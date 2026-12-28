import { findSentences, type ExampleHit } from "./corpus";

export type JigsawCard = {
  id: string;
  text: string;
  source: string;
};

export type JigsawSet = {
  id: "A" | "B" | "C";
  title: string;
  focus: string;
  cards: JigsawCard[];
};

function followingWord(sentence: string, expression: string) {
  const lower = sentence.toLowerCase();
  const target = expression.trim().toLowerCase();
  const start = lower.indexOf(target);
  if (start < 0) return "";
  const after = sentence.slice(start + target.length).trim();
  return after.split(/\s+/)[0]?.replace(/[^A-Za-z']/g, "") ?? "";
}

export function buildJigsawSets(expression: string): { count: number; sets: JigsawSet[] } {
  const hits = findSentences(expression, 12, 140);
  const buckets = new Map<string, ExampleHit[]>();
  for (const hit of hits) {
    const key = followingWord(hit.text, expression) || "기타";
    const list = buckets.get(key) ?? [];
    list.push(hit);
    buckets.set(key, list);
  }

  const ranked = [...buckets.entries()].sort((a, b) => b[1].length - a[1].length);
  const labels: Array<"A" | "B" | "C"> = ["A", "B", "C"];
  const sets: JigsawSet[] = labels.map((id, index) => {
    const group = ranked[index];
    const cards = (group?.[1] ?? hits.slice(index * 3, index * 3 + 3)).slice(0, 3).map((hit) => ({
      id: hit.id,
      text: hit.text,
      source: "Tatoeba",
    }));
    return {
      id,
      title: `세트 ${id}`,
      focus: group
        ? group[0] === "기타"
          ? "표현이 문장 끝에 오는 용례"
          : `표현 뒤에 '${group[0]}'가 오는 용례`
        : "나머지 용례",
      cards,
    };
  });

  return { count: hits.length, sets };
}
