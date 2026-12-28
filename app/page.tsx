"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getRole, roleHome } from "../lib/role";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const role = getRole();
    router.replace(role ? roleHome(role) : "/login");
  }, [router]);

  return (
    <main className="cm-wrap">
      <p className="cm-status">로그인 화면으로 이동하고 있습니다.</p>
    </main>
  );
}
