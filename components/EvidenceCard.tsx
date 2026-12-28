"use client";

import { useState } from "react";
import type { Item } from "../lib/types";

const VERDICT_LABEL = {
  natural: "자연스러움",
  awkward: "어색함",
  uncertain: "판단 보류",
} as const;

const TYPE_LABEL: Record<string, string> = {
  collocation: "연어",
  word_choice: "어휘 선택",
  preposition: "전치사",
  korean_calque: "한국어식 직역",
  other: "기타",
};

type Decision = "pending" | "accepted" | "edited" | "ignored";

export default function EvidenceCard({ item }: { item: Item }) {
  const [decision, setDecision] = useState<Decision>("pending");
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(item.teacher_note_ko);
  const [copied, setCopied] = useState(false);

  const o = item.evidence.original;
  const s = item.evidence.suggestion;
  const max = Math.max(o?.count ?? 0, s?.count ?? 0, 1);
  const bars = [s, o]
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .filter((r, i, arr) => arr.findIndex((x) => x.expression === r.expression) === i);
  const examples = [...new Set([...(s?.examples ?? []), ...(o?.examples ?? [])])].slice(0, 3);
  const source = s?.source ?? o?.source ?? "";
  const sufficient = item.confidence === "sufficient";

  async function copyNote() {
    try {
      await navigator.clipboard.writeText(note);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* 복사 실패 시 무시 */
    }
  }

  return (
    <article className={`cm-item ${decision === "ignored" ? "cm-item-ignored" : ""}`}>
      <header className="cm-item-head">
        <p className="cm-expr">
          {item.original}
          {item.suggestion && <span className="cm-arrow"> → </span>}
          {item.suggestion && <span className="cm-suggest">{item.suggestion}</span>}
        </p>
        <p className="cm-meta">
          <span>{TYPE_LABEL[item.type] ?? "기타"}</span>
          <span className={`cm-meta-verdict cm-${item.verdict}`}>
            {VERDICT_LABEL[item.verdict]}
          </span>
          <span className={sufficient ? "cm-meta-ok" : "cm-meta-weak"}>
            {sufficient ? "근거 충분" : "근거 불충분"}
          </span>
        </p>
      </header>

      {!sufficient && (
        <p className="cm-notice">
          코퍼스에서 확실한 근거를 찾지 못했습니다. 교사의 확인이 필요합니다.
          {item.llm_verdict !== item.verdict && (
            <>
              {" "}
              첫 판단은 “{VERDICT_LABEL[item.llm_verdict]}”였지만 근거가 부족해
              보류했습니다.
            </>
          )}
        </p>
      )}

      <section className="cm-block">
        <h3>빈도</h3>
        {bars.length === 0 ? (
          <p className="cm-muted">검색 결과가 없습니다.</p>
        ) : (
          <div className="cm-freq">
            {bars.map((r, i) => (
              <div className="cm-freq-row" key={`${r.expression}-${i}`}>
                <span className="cm-freq-name">{r.expression}</span>
                <span className="cm-freq-track">
                  <span
                    className="cm-freq-fill"
                    style={{ width: `${(r.count / max) * 100}%` }}
                  />
                </span>
                <span className="cm-freq-count">{r.count}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="cm-block">
        <h3>
          용례
          {source && <span className="cm-muted"> · {source}</span>}
        </h3>
        {examples.length === 0 ? (
          <p className="cm-muted">표시할 용례가 없습니다.</p>
        ) : (
          <ul className="cm-examples">
            {examples.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="cm-block">
        <h3>교사 메모</h3>
        {editing ? (
          <div className="cm-edit">
            <textarea
              className="cm-textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
            <button
              type="button"
              className="cm-btn"
              onClick={() => {
                setEditing(false);
                setDecision("edited");
              }}
            >
              저장
            </button>
          </div>
        ) : (
          <p className="cm-note">{note}</p>
        )}
      </section>

      <footer className="cm-item-actions">
        <p className="cm-decision">
          {decision === "accepted" && "수락함"}
          {decision === "edited" && "수정해서 사용"}
          {decision === "ignored" && "무시함"}
        </p>
        <div className="cm-item-btns">
          <button type="button" className="cm-btn" onClick={() => setDecision("accepted")}>
            수락
          </button>
          <button type="button" className="cm-btn" onClick={() => setEditing(true)}>
            수정
          </button>
          <button type="button" className="cm-btn" onClick={() => setDecision("ignored")}>
            무시
          </button>
          <button type="button" className="cm-btn cm-btn-quiet" onClick={copyNote}>
            {copied ? "복사됨" : "설명 복사"}
          </button>
        </div>
      </footer>
    </article>
  );
}
