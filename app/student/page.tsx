"use client";

import { useMemo, useState } from "react";
import RoleBar from "../../components/RoleBar";
import RoleGate from "../../components/RoleGate";
import type { Level, KwicLine, QuizItem } from "../../lib/student";
import "../corpusmate.css";

const STEPS = ["관찰", "가설", "확인", "실험", "성찰"] as const;
const SAMPLES = ["make a decision", "discussed about", "very recommended"];

type ExploreResult = {
  expression: string;
  count: number;
  source: string;
  insufficient: boolean;
  kwic: KwicLine[];
};

type ConfirmResult = {
  comment: string;
  watch: string;
  comparison: { expression: string; count: number; source: string }[];
  cached?: boolean;
};

export default function StudentPage() {
  const [step, setStep] = useState(0);
  const [level, setLevel] = useState<Level>("high");
  const [expression, setExpression] = useState("make a decision");
  const [explore, setExplore] = useState<ExploreResult | null>(null);
  const [hypothesis, setHypothesis] = useState("");
  const [compareWith, setCompareWith] = useState("do a decision");
  const [confirm, setConfirm] = useState<ConfirmResult | null>(null);
  const [quiz, setQuiz] = useState<QuizItem[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [choice, setChoice] = useState("");
  const [hintLevel, setHintLevel] = useState(0);
  const [checked, setChecked] = useState<null | boolean>(null);
  const [wordbook, setWordbook] = useState<string[]>([]);
  const [understanding, setUnderstanding] = useState("보통");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentQuiz = quiz[quizIndex];
  const examples = useMemo(() => explore?.kwic.map((k) => k.text) ?? [], [explore]);

  async function runExplore() {
    if (!expression.trim() || loading) return;
    setLoading(true);
    setError(null);
    setConfirm(null);
    setQuiz([]);
    setChecked(null);
    try {
      const res = await fetch("/api/student/explore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expression, level }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "검색에 실패했습니다.");
      setExplore(data);
      setStep(0);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }

  async function runConfirm() {
    if (!explore || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expression: explore.expression,
          hypothesis,
          compareWith,
          level,
          examples,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "확인에 실패했습니다.");
      setConfirm(data);
      setStep(2);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }

  async function runQuiz() {
    if (!explore || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expression: explore.expression, level }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "문제를 만들지 못했습니다.");
      setQuiz(data.items ?? []);
      setQuizIndex(0);
      setChoice("");
      setHintLevel(0);
      setChecked(null);
      setStep(3);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }

  function submitAnswer() {
    if (!currentQuiz || !choice) return;
    setChecked(choice.toLowerCase() === currentQuiz.answer.toLowerCase());
  }

  function saveWord() {
    if (!explore) return;
    setWordbook((prev) => (prev.includes(explore.expression) ? prev : [...prev, explore.expression]));
    const saved = JSON.parse(sessionStorage.getItem("corpusmate-wordbook") ?? "[]") as string[];
    if (!saved.includes(explore.expression)) {
      sessionStorage.setItem("corpusmate-wordbook", JSON.stringify([...saved, explore.expression]));
    }
  }

  return (
    <main className="cm-wrap">
      <RoleGate role="student">
        <RoleBar role="student" />
        <div className="cm-shell">
          <header className="cm-header">
            <div>
              <p className="cm-kicker">학생용</p>
              <h1 className="cm-pixel">CorpusMate</h1>
            </div>
          </header>

          <ol className="cm-steps">
            {STEPS.map((name, i) => (
              <li key={name} className={i === step ? "is-on" : i < step ? "is-done" : ""}>
                {i + 1}. {name}
              </li>
            ))}
          </ol>

          <section className="cm-window">
            <header className="cm-window-bar">
              <span>학습 노트</span>
              <span>student.txt</span>
            </header>
            <div className="cm-window-body">
              <p className="cm-privacy">이름이나 학교 같은 개인정보는 입력하지 마세요.</p>

              <div className="cm-level">
                <span className="cm-label">학습 수준</span>
                <button type="button" className={`cm-btn ${level === "middle" ? "is-on" : ""}`} onClick={() => setLevel("middle")}>
                  중학생
                </button>
                <button type="button" className={`cm-btn ${level === "high" ? "is-on" : ""}`} onClick={() => setLevel("high")}>
                  고등학생
                </button>
              </div>

              <label className="cm-label" htmlFor="expr">
                찾아볼 표현
              </label>
              <div className="cm-search-row">
                <input
                  id="expr"
                  className="cm-input"
                  value={expression}
                  onChange={(e) => setExpression(e.target.value)}
                  placeholder="예: make a decision"
                />
                <button type="button" className="cm-btn cm-btn-primary" onClick={runExplore} disabled={loading}>
                  {loading && step === 0 ? "찾는 중" : "용례 보기"}
                </button>
              </div>
              <div className="cm-sample-row">
                {SAMPLES.map((s) => (
                  <button key={s} type="button" className="cm-btn" onClick={() => setExpression(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {error && <p className="cm-error">{error}</p>}

          {explore && (
            <section className="cm-window">
              <header className="cm-window-bar">
                <span>1. 관찰</span>
                <span>
                  {explore.count}건 · {explore.source}
                </span>
              </header>
              <div className="cm-window-body">
                <p className="cm-note-inline">
                  Tatoeba는 일상 문장 모음입니다. 일부 어색한 문장이 있을 수 있습니다. 문장 번호는 출처 표시용입니다.
                </p>
                {explore.insufficient && (
                  <p className="cm-notice">검색 건수가 적어 근거가 충분하지 않을 수 있습니다. 단정하지 말고 용례를 그대로 살펴보세요.</p>
                )}
                {explore.kwic.length === 0 ? (
                  <p className="cm-status">보여 줄 용례가 없습니다. 다른 표현으로 찾아보세요.</p>
                ) : (
                  <div className="cm-kwic">
                    {explore.kwic.map((line) => (
                      <div key={line.id} className="cm-kwic-row">
                        <span className="cm-kwic-left">{line.left}</span>
                        <mark>{line.key}</mark>
                        <span className="cm-kwic-right">{line.right}</span>
                        <small>#{line.id}</small>
                      </div>
                    ))}
                  </div>
                )}
                <div className="cm-actions-main">
                  <button type="button" className="cm-btn cm-btn-primary" onClick={() => setStep(1)} disabled={explore.kwic.length === 0}>
                    가설 세우기
                  </button>
                </div>
              </div>
            </section>
          )}

          {explore && step >= 1 && (
            <section className="cm-window">
              <header className="cm-window-bar">
                <span>2. 가설</span>
                <span>AI 설명 전</span>
              </header>
              <div className="cm-window-body">
                <label className="cm-label" htmlFor="hypo">
                  용례에서 발견한 공통점을 적어 보세요
                </label>
                <textarea
                  id="hypo"
                  className="cm-textarea"
                  rows={3}
                  value={hypothesis}
                  onChange={(e) => setHypothesis(e.target.value)}
                  placeholder="예: decision 앞에는 make가 자주 오는 것 같다."
                />
                <label className="cm-label" htmlFor="compare">
                  비교해 볼 표현
                </label>
                <input
                  id="compare"
                  className="cm-input"
                  value={compareWith}
                  onChange={(e) => setCompareWith(e.target.value)}
                />
                <div className="cm-actions-main">
                  <button type="button" className="cm-btn" onClick={() => { setHypothesis(""); runConfirm(); }}>
                    건너뛰기
                  </button>
                  <button type="button" className="cm-btn cm-btn-primary" onClick={runConfirm} disabled={loading}>
                    {loading && step <= 2 ? "확인 중" : "AI에게 확인받기"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {confirm && (
            <section className="cm-window">
              <header className="cm-window-bar">
                <span>3. 확인</span>
                <span>AI 해석</span>
              </header>
              <div className="cm-window-body">
                {confirm.cached && <p className="cm-note-inline">저장된 시연 결과입니다.</p>}
                <p className="cm-ai-label">AI 해석 · 제시된 용례 범위</p>
                <p className="cm-note">{confirm.comment}</p>
                {confirm.watch && <p className="cm-notice">{confirm.watch}</p>}
                {confirm.comparison.length > 0 && (
                  <div className="cm-compare">
                    <p className="cm-label">코퍼스 건수 비교</p>
                    {confirm.comparison.map((row) => (
                      <p key={row.expression}>
                        <span className="cm-pixel">{row.expression}</span> {row.count}건
                      </p>
                    ))}
                  </div>
                )}
                <div className="cm-actions-main">
                  <button type="button" className="cm-btn cm-btn-primary" onClick={runQuiz} disabled={loading}>
                    {loading && step === 2 ? "문제 준비 중" : "문제로 연습하기"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {step >= 3 && (
            <section className="cm-window">
              <header className="cm-window-bar">
                <span>4. 실험</span>
                <span>{quiz.length ? `${quizIndex + 1} / ${quiz.length}` : "문제 없음"}</span>
              </header>
              <div className="cm-window-body">
                {quiz.length === 0 ? (
                  <p className="cm-status">
                    두 단어 이상인 표현에서, 검증된 오답 보기가 있을 때만 문제를 만듭니다. 지금은 용례 관찰로 충분합니다.
                  </p>
                ) : currentQuiz ? (
                  <>
                    <p className="cm-sentence">{currentQuiz.prompt}</p>
                    <p className="cm-muted">{currentQuiz.source}</p>
                    <div className="cm-choices">
                      {currentQuiz.choices.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`cm-btn ${choice === c ? "is-on" : ""}`}
                          onClick={() => {
                            setChoice(c);
                            setChecked(null);
                          }}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    {hintLevel > 0 && <p className="cm-notice">{currentQuiz.hints[hintLevel - 1]}</p>}
                    {checked !== null && (
                      <p className={checked ? "cm-ok-text" : "cm-error"}>
                        {checked ? "맞았습니다." : "다시 보기를 골라 보세요."} {checked || hintLevel >= 3 ? currentQuiz.explanation : ""}
                      </p>
                    )}
                    <div className="cm-actions-main">
                      <button
                        type="button"
                        className="cm-btn"
                        onClick={() => setHintLevel((n) => Math.min(3, n + 1))}
                        disabled={hintLevel >= 3}
                      >
                        힌트 {Math.min(3, hintLevel + 1)}
                      </button>
                      <button type="button" className="cm-btn cm-btn-primary" onClick={submitAnswer} disabled={!choice}>
                        제출
                      </button>
                      {checked && quizIndex < quiz.length - 1 && (
                        <button
                          type="button"
                          className="cm-btn"
                          onClick={() => {
                            setQuizIndex((n) => n + 1);
                            setChoice("");
                            setHintLevel(0);
                            setChecked(null);
                          }}
                        >
                          다음 문제
                        </button>
                      )}
                      {checked && quizIndex === quiz.length - 1 && (
                        <button type="button" className="cm-btn cm-btn-primary" onClick={() => setStep(4)}>
                          성찰하기
                        </button>
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            </section>
          )}

          {step >= 4 && explore && (
            <section className="cm-window">
              <header className="cm-window-bar">
                <span>5. 성찰</span>
                <span>세션 저장</span>
              </header>
              <div className="cm-window-body">
                <p className="cm-note">오늘 살펴본 표현을 단어장에 담고, 이해 정도를 스스로 표시해 보세요.</p>
                <div className="cm-level">
                  {["아직 헷갈림", "보통", "잘 알겠음"].map((label) => (
                    <button
                      key={label}
                      type="button"
                      className={`cm-btn ${understanding === label ? "is-on" : ""}`}
                      onClick={() => setUnderstanding(label)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button type="button" className="cm-btn cm-btn-primary" onClick={saveWord}>
                  단어장에 담기
                </button>
                {wordbook.length > 0 && (
                  <ul className="cm-wordbook">
                    {wordbook.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          <footer className="cm-footer">
            용례를 먼저 보고 스스로 규칙을 찾아보세요!
          </footer>
        </div>
      </RoleGate>
    </main>
  );
}
