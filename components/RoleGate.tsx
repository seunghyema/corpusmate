"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getRole, type Role } from "../lib/role";

export default function RoleGate({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const current = getRole();
    if (current !== role) {
      router.replace("/login");
      return;
    }
    setReady(true);
  }, [role, router]);

  if (!ready) return <p className="cm-status">화면을 준비하고 있습니다.</p>;
  return <>{children}</>;
}
