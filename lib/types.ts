export type SearchResult = {
  expression: string;
  count: number;
  examples: string[];
  source: string;
};

export type Verdict = "natural" | "awkward" | "uncertain";

export type Item = {
  original: string;
  type: string;
  verdict: Verdict;
  llm_verdict: Verdict;
  confidence: "sufficient" | "insufficient";
  suggestion: string;
  teacher_note_ko: string;
  evidence: { original: SearchResult | null; suggestion: SearchResult | null };
};

export type TraceEntry = { tool: string; args: any; result: any };

export type AnalyzeResponse = { items: Item[]; trace: TraceEntry[] };