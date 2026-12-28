"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { roleFromId, roleHome, setRole, type Role } from "../../lib/role";
import "../corpusmate.css";

export default function LoginPage() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function enter(role: Role) {
    setLoading(true);
    setError(null);
    setRole(role);
    window.setTimeout(() => {
      router.push(roleHome(role));
    }, 700);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const role = roleFromId(id);
    if (!role) {
      setError("아이디에 학생용 또는 교사용을 입력해 주세요.");
      return;
    }
    enter(role);
  }

  return (
    <main className="cm-wrap">
      <div className="cm-shell cm-login">
        <section className="cm-window">
          <header className="cm-window-bar">
            <span className="cm-pixel">CorpusMate</span>
            <span>login.exe</span>
          </header>
          <div className="cm-window-body">
            <p className="cm-kicker">코퍼스로 배우는 영어</p>
            <h1 className="cm-pixel">CorpusMate</h1>
            <p className="cm-lead">아래 역할로 바로 시작할 수 있습니다.</p>

            <form onSubmit={onSubmit} className="cm-login-form">
              <label className="cm-label" htmlFor="login-id">
                아이디
              </label>
              <input
                id="login-id"
                className="cm-input"
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="학생용 또는 교사용"
                autoComplete="off"
              />
              <button type="submit" className="cm-btn cm-btn-primary" disabled={loading}>
                {loading ? "이동 중" : "시작하기"}
              </button>
            </form>

            {error && <p className="cm-error">{error}</p>}

            <div className="cm-role-cards">
              <button type="button" className="cm-role-card" onClick={() => enter("student")} disabled={loading}>
                <strong>학생으로 시작하기</strong>
                <span>용례를 보고 연습합니다.</span>
              </button>
              <button type="button" className="cm-role-card" onClick={() => enter("teacher")} disabled={loading}>
                <strong>교사로 시작하기</strong>
                <span>학생 문장을 코퍼스 근거로 확인합니다.</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
