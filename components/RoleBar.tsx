"use client";

import { useRouter } from "next/navigation";
import { clearRole, roleHome, setRole, type Role } from "../lib/role";

export default function RoleBar({ role }: { role: Role }) {
  const router = useRouter();
  const other: Role = role === "student" ? "teacher" : "student";

  function switchRole() {
    setRole(other);
    router.push(roleHome(other));
  }

  function logout() {
    clearRole();
    router.push("/login");
  }

  return (
    <div className="cm-rolebar">
      <p>
        <span className="cm-pixel">CorpusMate</span>
        <span>{role === "student" ? "학생 모드" : "교사 모드"}</span>
      </p>
      <div>
        {role === "teacher" && (
          <button type="button" className="cm-btn" onClick={() => router.push("/teacher/group")}>
            모둠 자료
          </button>
        )}
        {role === "teacher" && (
          <button type="button" className="cm-btn" onClick={() => router.push("/teacher")}>
            채점 보조
          </button>
        )}
        <button type="button" className="cm-btn" onClick={switchRole}>
          {other === "student" ? "학생으로 전환" : "교사로 전환"}
        </button>
        <button type="button" className="cm-btn" onClick={logout}>
          나가기
        </button>
      </div>
    </div>
  );
}
