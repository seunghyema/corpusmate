export type Role = "student" | "teacher";

const KEY = "corpusmate-role";

export function getRole(): Role | null {
  if (typeof window === "undefined") return null;
  const value = sessionStorage.getItem(KEY);
  return value === "student" || value === "teacher" ? value : null;
}

export function setRole(role: Role) {
  sessionStorage.setItem(KEY, role);
}

export function clearRole() {
  sessionStorage.removeItem(KEY);
}

export function roleFromId(id: string): Role | null {
  const value = id.trim().toLowerCase();
  if (["학생용", "student", "demo-student", "학생"].includes(value) || id.trim() === "학생용") {
    return "student";
  }
  if (["교사용", "teacher", "demo-teacher", "교사"].includes(value) || id.trim() === "교사용") {
    return "teacher";
  }
  return null;
}

export function roleHome(role: Role) {
  return role === "student" ? "/student" : "/teacher";
}
