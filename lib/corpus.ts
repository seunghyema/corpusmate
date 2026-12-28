import fs from "node:fs";
import path from "node:path";

type Sentence = { id: string; original: string; lower: string };

const SOURCE_NAME = "Tatoeba";
let cache: Sentence[] | null = null;

function loadSentences(): Sentence[] {
  if (cache) return cache;
  const file = path.join(process.cwd(), "data", "eng_sentences.tsv");
  const lines = fs.readFileSync(file, "utf-8").split("\n");
  const sentences: Sentence[] = [];
  for (const line of lines) {
    const cols = line.split("\t");
    const id = cols[0]?.trim();
    const text = cols[2]?.trim();
    if (id && text) sentences.push({ id, original: text, lower: text.toLowerCase() });
  }
  cache = sentences;
  return sentences;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export type ExampleHit = {
  id: string;
  text: string;
};

export type SearchResult = {
  expression: string;
  count: number;
  examples: string[];
  hits: ExampleHit[];
  source: string;
};

export type SearchOptions = {
  maxLen?: number;
  preferShort?: boolean;
};

export function searchCorpus(expression: string, limit = 3, options: SearchOptions = {}): SearchResult {
  const pattern = new RegExp(`\\b${escapeRegExp(expression.toLowerCase())}\\b`);
  let count = 0;
  const matched: ExampleHit[] = [];
  for (const { id, original, lower } of loadSentences()) {
    if (!pattern.test(lower)) continue;
    count++;
    if (options.maxLen && original.length > options.maxLen) continue;
    matched.push({ id, text: original });
  }

  const withContext = matched.filter((hit) => hit.text.trim().length > expression.trim().length + 8);
  const source = withContext.length >= limit ? withContext : matched;
  const pool = options.preferShort
    ? [...source].sort((a, b) => Math.abs(a.text.length - 52) - Math.abs(b.text.length - 52))
    : source;
  const hits = pool.slice(0, limit);
  return {
    expression,
    count,
    examples: hits.map((h) => h.text),
    hits,
    source: SOURCE_NAME,
  };
}

export function compareExpressions(expressions: string[]): SearchResult[] {
  return expressions.map((expr) => searchCorpus(expr, 1));
}

export function findSentences(expression: string, limit = 20, maxLen?: number): ExampleHit[] {
  return searchCorpus(expression, limit, { maxLen, preferShort: true }).hits;
}
