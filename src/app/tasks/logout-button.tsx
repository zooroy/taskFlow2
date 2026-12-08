"use client";

// 登出按鈕：呼叫 POST /api/auth/logout，完成後導到 /login。

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button type="button" onClick={handleClick} disabled={pending}>
      登出
    </button>
  );
}
