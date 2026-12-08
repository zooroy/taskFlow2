"use client";

// 登入頁：送出到 POST /api/auth/login，成功後導到 /tasks。

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const FALLBACK_ERROR = "登入失敗，請稍後再試";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: form.get("username"),
          password: form.get("password"),
        }),
      });
      if (response.ok) {
        router.push("/tasks");
        return;
      }
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? FALLBACK_ERROR);
    } catch {
      setError(FALLBACK_ERROR);
    }
    setSubmitting(false);
  }

  return (
    <main>
      <h1>登入</h1>
      <form onSubmit={handleSubmit}>
        <label>
          帳號
          <input name="username" autoComplete="username" required />
        </label>
        <label>
          密碼
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "登入中…" : "登入"}
        </button>
      </form>
    </main>
  );
}
