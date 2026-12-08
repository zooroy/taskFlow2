// POST /api/auth/login：比對環境變數裡的帳號和密碼雜湊，成功時發出 session cookie。

import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { verifyPassword } from "@/lib/password";
import {
  MissingAuthConfigError,
  SESSION_COOKIE_NAME,
  createSessionToken,
  getAuthConfig,
  sessionCookieOptions,
  type AuthConfig,
} from "@/lib/session";

const INVALID_CREDENTIALS = "帳號或密碼錯誤";

// 先雜湊再比較，讓比較時間跟字串長度無關。
function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

async function readCredentials(
  request: NextRequest,
): Promise<{ username: string; password: string } | null> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) return null;
  const { username, password } = body as Record<string, unknown>;
  if (typeof username !== "string" || typeof password !== "string") return null;
  if (username.length === 0 || password.length === 0) return null;
  return { username, password };
}

export async function POST(request: NextRequest) {
  let config: AuthConfig;
  try {
    config = getAuthConfig();
  } catch (error) {
    if (error instanceof MissingAuthConfigError) {
      console.error(error.message);
      return NextResponse.json({ error: "登入設定不完整" }, { status: 500 });
    }
    throw error;
  }

  const credentials = await readCredentials(request);
  if (!credentials) {
    return NextResponse.json({ error: "請輸入帳號和密碼" }, { status: 400 });
  }

  // 帳號錯誤時也照樣比對密碼，避免從回應時間看出帳號是否正確。
  const usernameMatches = safeEqual(credentials.username, config.username);
  const passwordMatches = await verifyPassword(credentials.password, config.passwordHash);
  if (!usernameMatches || !passwordMatches) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }

  const { token, expiresAt } = await createSessionToken(config.username, config.sessionSecret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions(expiresAt));
  return response;
}
