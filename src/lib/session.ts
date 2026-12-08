// 登入設定和 session token。
// 不依賴 next/headers，讓 proxy.ts、Route Handler 和單元測試都能使用。

import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const REQUIRED_ENV = ["AUTH_USERNAME", "AUTH_PASSWORD_HASH", "SESSION_SECRET"] as const;

type Env = Record<string, string | undefined>;

export type AuthConfig = {
  username: string;
  passwordHash: string;
  sessionSecret: string;
};

// SESSION_SECRET 太短時，簽章容易被暴力破解。
export const MIN_SESSION_SECRET_BYTES = 32;

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

// 錯誤訊息只包含設定名稱，不包含任何設定值。
export class AuthConfigError extends Error {
  constructor(
    readonly names: string[],
    message: string,
  ) {
    super(message);
    this.name = "AuthConfigError";
  }
}

export function getAuthConfig(env: Env = process.env): AuthConfig {
  const missing = REQUIRED_ENV.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new AuthConfigError(missing, `缺少登入設定：${missing.join(", ")}`);
  }
  if (byteLength(env.SESSION_SECRET!) < MIN_SESSION_SECRET_BYTES) {
    throw new AuthConfigError(
      ["SESSION_SECRET"],
      `登入設定不正確：SESSION_SECRET 至少需要 ${MIN_SESSION_SECRET_BYTES} bytes`,
    );
  }
  return {
    username: env.AUTH_USERNAME!,
    passwordHash: env.AUTH_PASSWORD_HASH!,
    sessionSecret: env.SESSION_SECRET!,
  };
}

function signingKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(
  username: string,
  secret: string,
  now: Date = new Date(),
): Promise<{ token: string; expiresAt: Date }> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  const expiresAt = issuedAt + SESSION_TTL_SECONDS;
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAt)
    .sign(signingKey(secret));
  return { token, expiresAt: new Date(expiresAt * 1000) };
}

// 簽章不符、已過期、帳號不符或格式錯誤，一律視為未登入。
export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  username: string,
  now: Date = new Date(),
): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, signingKey(secret), {
      algorithms: ["HS256"],
      subject: username,
      currentDate: now,
    });
    return true;
  } catch {
    return false;
  }
}

// 從 cookie 值判斷是否登入；設定不完整或不正確時一律視為未登入。
export async function isSessionValid(
  token: string | undefined,
  env: Env = process.env,
): Promise<boolean> {
  const secret = env.SESSION_SECRET;
  const username = env.AUTH_USERNAME;
  if (!secret || !username || byteLength(secret) < MIN_SESSION_SECRET_BYTES) return false;
  return verifySessionToken(token, secret, username);
}

type CookieReader = { cookies: { get(name: string): { value: string } | undefined } };

// 從請求的 session cookie 判斷是否登入（proxy.ts 和 Route Handler 使用）。
export function isRequestAuthenticated(request: CookieReader): Promise<boolean> {
  return isSessionValid(request.cookies.get(SESSION_COOKIE_NAME)?.value);
}

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export function unauthorizedResponse(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
