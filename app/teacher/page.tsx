"use client";

import { useState } from "react";
import EvidenceCard from "../../components/EvidenceCard";
import RoleBar from "../../components/RoleBar";
import RoleGate from "../../components/RoleGate";
import type { AnalyzeResponse, Item, TraceEntry } from "../../lib/types";
import "../corpusmate.css";

const SAMPLES = [
  "This book is very recommended by my teacher.",
  "I discussed about the problem with my friend.",
  "She made a big decision to study abroad.",
];

function buildSegments(text: string, items: Item[]) {
  const lower = text.toLowerCase();
  const found: { start: number; end: number; idx: number }[] = [];
  items.forEach((it, idx) => {
    if (!it.original) return;
    const start = lower.indexOf(it.original.toLowerCase());
    if (start >= 0) found.push({ start, end: start + it.original.length, idx });
  });
  found.sort((a, b) => a.start - b.start);

  const segs: { text: string; idx: number | null }[] = [];
  let cursor = 0;
  for (const f of found) {
    if (f.start < cursor) continue;
    if (f.start > cursor) segs.push({ text: text.slice(cursor, f.start), idx: null });
    segs.push({ text: text.slice(f.start, f.end), idx: f.idx });
    cursor = f.end;
  }
  if (cursor < text.length) segs.push({ text: text.slice(cursor), idx: null });
  return segs;
}

function describeTrace(t: TraceEntry): string {
  if (t.tool === "search_corpus") {
    return `"${t.args?.expression}" 검색 → ${t.result?.count ?? 0}건`;
  }
  if (t.tool === "compare_expressions" && Array.isArray(t.result)) {
    return "빈도 비교 → " + t.result.map((r: any) => `"${r.expression}" ${r.count}건`).join(", ");
  }
  return t.tool;
}

export default function TeacherPage() {
  const [text, setText] = useState("");
  const [analyzed, setAnalyzed] = useState("");
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (!text.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "요청에 실패했어요.");
      setAnalyzed(text);
      setResult(data);
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      setError(
        msg.includes("429")
          ? "무료 사용 한도에 잠시 걸렸어요. 1분쯤 뒤에 다시 시도해 주세요."
          : msg
      );
    } finally {
      setLoading(false);
    }
  }

  const segments = result ? buildSegments(analyzed, result.items) : [];

  return (
    <main className="cm-wrap">
      <RoleGate role="teacher">
        <RoleBar role="teacher" />
        <div className="cm-shell">
          <header className="cm-header">
            <div>
              <p className="cm-kicker">교사용</p>
              <h1 className="cm-pixel">CorpusMate</h1>
            </div>
          </header>

          <section className="cm-window">
            <header className="cm-window-bar">
              <span>채점 보조</span>
              <span>teacher.txt</span>
            </header>
            <div className="cm-window-body">
              <label className="cm-label" htmlFor="student-text">
                학생 작문
              </label>
              <textarea
                id="student-text"
                className="cm-textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="학생이 쓴 영어 문장을 입력하세요."
                rows={4}
              />

              <div className="cm-samples">
                <p className="cm-label">예시 문장</p>
                <ul>
                  {SAMPLES.map((s) => (
                    <li key={s}>
                      <button type="button" onClick={() => setText(s)}>
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="cm-actions-main">
                <button
                  type="button"
                  className="cm-btn cm-btn-primary"
                  onClick={run}
                  disabled={loading || !text.trim()}
                >
                  {loading ? "분석 중" : "분석하기"}
                </button>
              </div>
            </div>
          </section>

          {loading && <p className="cm-status">코퍼스에서 실제 용례를 찾고 있습니다.</p>}
          {error && <p className="cm-error">{error}</p>}

          {result && (
            <section className="cm-result">
              <div className="cm-result-head">
                <h2>확인 결과</h2>
                <p>{result.items.length === 0 ? "표시할 표현이 없습니다" : `${result.items.length}개 표현`}</p>
              </div>

              <div className="cm-sentence-block">
                <p className="cm-label">원문</p>
                <p className="cm-sentence">
                  {segments.map((seg, i) =>
                    seg.idx === null ? (
                      <span key={i}>{seg.text}</span>
                    ) : (
                      <mark key={i} className={`cm-hl cm-${result.items[seg.idx].verdict}`}>
                        {seg.text}
                      </mark>
                    )
                  )}
                </p>
              </div>

              {result.items.length === 0 ? (
                <p className="cm-status">확인이 필요한 표현을 찾지 못했습니다.</p>
              ) : (
                <div className="cm-items">
                  {result.items.map((item, i) => (
                    <EvidenceCard key={`${analyzed}-${i}`} item={item} />
                  ))}
                </div>
              )}

              <details className="cm-trace">
                <summary>검색 기록 {result.trace.length}건</summary>
                <ul>
                  {result.trace.map((t, i) => (
                    <li key={i}>{describeTrace(t)}</li>
                  ))}
                </ul>
              </details>
            </section>
          )}

          <footer className="cm-footer">
            교사의 최종확인이 필요합니다. 현재 코퍼스(Tatoeba)는 짧은 일상 문장 위주이며, 이 도구는
            교사의 판단을 돕기 위한 것입니다.
          </footer>
        </div>
      </RoleGate>
    </main>
  );
}
