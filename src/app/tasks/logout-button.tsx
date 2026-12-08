"use client";

// 登出按鈕：呼叫 POST /api/auth/logout，成功後導到 /login。
// 失敗時 cookie 可能還在，所以不導向，顯示訊息讓使用者重試。

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) {
        router.push("/login");
        router.refresh();
        return;
      }
    } catch {
      // 網路錯誤：跟 API 失敗一樣處理
    }
    setError("登出失敗，請再試一次");
    setPending(false);
  }

  return (
    <>
      <button type="button" onClick={handleClick} disabled={pending}>
        登出
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
