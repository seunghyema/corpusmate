"use client";

import { useState } from "react";
import RoleBar from "../../../components/RoleBar";
import RoleGate from "../../../components/RoleGate";
import "../../corpusmate.css";

type GroupMaterialResponse = {
  expression: string;
  count: number;
  guide: string;
  cached?: boolean;
  sets: {
    id: string;
    title: string;
    focus: string;
    cards: { id: string; text: string; source: string }[];
  }[];
};

export default function GroupMaterialPage() {
  const [expression, setExpression] = useState("make a decision");
  const [data, setData] = useState<GroupMaterialResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (!expression.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/teacher/jigsaw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expression }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "자료를 만들지 못했습니다.");
      setData(json);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="cm-wrap">
      <RoleGate role="teacher">
        <RoleBar role="teacher" />
        <div className="cm-shell">
          <header className="cm-header">
            <div>
              <p className="cm-kicker">교사용 · 모둠 활동</p>
              <h1 className="cm-pixel">모둠 자료</h1>
            </div>
          </header>

          <section className="cm-window no-print">
            <header className="cm-window-bar">
              <span>자료 만들기</span>
              <span>group.txt</span>
            </header>
            <div className="cm-window-body">
              <label className="cm-label" htmlFor="group-expr">
                표현
              </label>
              <div className="cm-search-row">
                <input
                  id="group-expr"
                  className="cm-input"
                  value={expression}
                  onChange={(e) => setExpression(e.target.value)}
                />
                <button type="button" className="cm-btn cm-btn-primary" onClick={run} disabled={loading}>
                  {loading ? "만드는 중" : "카드 나누기"}
                </button>
              </div>
              <p className="cm-note-inline">세트 분배는 시작안입니다. 교사가 검토한 뒤 수업에 사용하세요.</p>
            </div>
          </section>

          {error && <p className="cm-error">{error}</p>}

          {data && (
            <section className="cm-print">
              <div className="cm-result-head">
                <h2>{data.expression}</h2>
                <p>{data.count}개 용례</p>
              </div>
              {data.cached && <p className="cm-note-inline">저장된 시연 결과입니다.</p>}
              <p className="cm-note">{data.guide}</p>
              <div className="cm-jigsaw-grid">
                {data.sets.map((set) => (
                  <article key={set.id} className="cm-window">
                    <header className="cm-window-bar">
                      <span>{set.title}</span>
                      <span>{set.focus}</span>
                    </header>
                    <div className="cm-window-body">
                      {set.cards.length === 0 ? (
                        <p className="cm-muted">이 세트에 넣을 용례가 부족합니다.</p>
                      ) : (
                        <ul className="cm-examples">
                          {set.cards.map((card) => (
                            <li key={card.id}>
                              {card.text}
                              <small>
                                {" "}
                                · {card.source} #{card.id}
                              </small>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <button type="button" className="cm-btn no-print" onClick={() => window.print()}>
                인쇄
              </button>
            </section>
          )}
        </div>
      </RoleGate>
    </main>
  );
}
