// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  AuthConfigError,
  MIN_SESSION_SECRET_BYTES,
  SESSION_TTL_SECONDS,
  createSessionToken,
  getAuthConfig,
  isSessionValid,
  sessionCookieOptions,
  verifySessionToken,
} from "./session";

const SECRET = "unit-test-session-secret-0123456789abcdef";
const USERNAME = "owner";

const fullEnv = {
  AUTH_USERNAME: USERNAME,
  AUTH_PASSWORD_HASH: "scrypt:16384:8:1:c2FsdA==:aGFzaA==",
  SESSION_SECRET: SECRET,
};

describe("getAuthConfig", () => {
  it("三個設定都有時回傳設定值", () => {
    expect(getAuthConfig(fullEnv)).toEqual({
      username: USERNAME,
      passwordHash: fullEnv.AUTH_PASSWORD_HASH,
      sessionSecret: SECRET,
    });
  });

  it.each(["AUTH_USERNAME", "AUTH_PASSWORD_HASH", "SESSION_SECRET"])(
    "[@sc-login-missing-config] 缺少 %s 時丟出錯誤，訊息只包含名稱、不包含設定值",
    (name) => {
      const env = { ...fullEnv, [name]: "" };
      let error: unknown;
      try {
        getAuthConfig(env);
      } catch (e) {
        error = e;
      }
      expect(error).toBeInstanceOf(AuthConfigError);
      expect((error as AuthConfigError).names).toEqual([name]);
      const message = (error as Error).message;
      expect(message).toContain(name);
      for (const value of Object.values(fullEnv)) expect(message).not.toContain(value);
    },
  );

  it("[@sc-login-short-secret] SESSION_SECRET 少於 32 bytes 時丟出錯誤，訊息不包含金鑰", () => {
    const shortSecret = "x".repeat(MIN_SESSION_SECRET_BYTES - 1);
    let error: unknown;
    try {
      getAuthConfig({ ...fullEnv, SESSION_SECRET: shortSecret });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(AuthConfigError);
    expect((error as AuthConfigError).names).toEqual(["SESSION_SECRET"]);
    expect((error as Error).message).not.toContain(shortSecret);
  });

  it("[@sc-login-short-secret] SESSION_SECRET 剛好 32 bytes 時可以使用", () => {
    const secret = "x".repeat(MIN_SESSION_SECRET_BYTES);
    expect(getAuthConfig({ ...fullEnv, SESSION_SECRET: secret }).sessionSecret).toBe(secret);
  });

  it("[@sc-login-missing-config] 全部缺少時列出三個名稱", () => {
    expect(() => getAuthConfig({})).toThrow(
      "缺少登入設定：AUTH_USERNAME, AUTH_PASSWORD_HASH, SESSION_SECRET",
    );
  });
});

describe("session token", () => {
  it("[@sc-session-within-ttl] 剛簽發的 token 有效，到期時間是 7 天後", async () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const { token, expiresAt } = await createSessionToken(USERNAME, SECRET, now);
    expect(expiresAt.getTime() - now.getTime()).toBe(SESSION_TTL_SECONDS * 1000);
    await expect(verifySessionToken(token, SECRET, USERNAME, now)).resolves.toBe(true);
  });

  it("[@sc-session-within-ttl] 7 天內仍然有效", async () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const { token } = await createSessionToken(USERNAME, SECRET, now);
    const later = new Date(now.getTime() + (SESSION_TTL_SECONDS - 60) * 1000);
    await expect(verifySessionToken(token, SECRET, USERNAME, later)).resolves.toBe(true);
  });

  it("[@sc-session-expired] 超過 7 天就失效", async () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const { token } = await createSessionToken(USERNAME, SECRET, now);
    const later = new Date(now.getTime() + (SESSION_TTL_SECONDS + 1) * 1000);
    await expect(verifySessionToken(token, SECRET, USERNAME, later)).resolves.toBe(false);
  });

  it("[@sc-session-tampered] 內容被竄改時失效", async () => {
    const { token } = await createSessionToken(USERNAME, SECRET);
    const [header, , signature] = token.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: USERNAME, exp: 9999999999 }),
    ).toString("base64url");
    await expect(
      verifySessionToken(`${header}.${forgedPayload}.${signature}`, SECRET, USERNAME),
    ).resolves.toBe(false);
  });

  it("用不同金鑰簽發的 token 無效", async () => {
    const { token } = await createSessionToken(USERNAME, "another-secret-0123456789abcdefghij");
    await expect(verifySessionToken(token, SECRET, USERNAME)).resolves.toBe(false);
  });

  it("帳號不符時無效", async () => {
    const { token } = await createSessionToken("someone-else", SECRET);
    await expect(verifySessionToken(token, SECRET, USERNAME)).resolves.toBe(false);
  });

  it.each([
    ["沒有 token", undefined],
    ["空字串", ""],
    ["不是 JWT", "not-a-jwt"],
  ])("%s 時無效", async (_label, token) => {
    await expect(verifySessionToken(token, SECRET, USERNAME)).resolves.toBe(false);
  });
});

describe("isSessionValid", () => {
  it("用環境變數的金鑰和帳號驗證", async () => {
    const { token } = await createSessionToken(USERNAME, SECRET);
    await expect(isSessionValid(token, fullEnv)).resolves.toBe(true);
  });

  it("[@sc-login-short-secret] SESSION_SECRET 少於 32 bytes 時一律視為未登入", async () => {
    const shortSecret = "x".repeat(MIN_SESSION_SECRET_BYTES - 1);
    const { token } = await createSessionToken(USERNAME, shortSecret);
    await expect(isSessionValid(token, { ...fullEnv, SESSION_SECRET: shortSecret })).resolves.toBe(
      false,
    );
  });

  it("設定不完整時一律視為未登入", async () => {
    const { token } = await createSessionToken(USERNAME, SECRET);
    await expect(isSessionValid(token, { ...fullEnv, SESSION_SECRET: undefined })).resolves.toBe(
      false,
    );
    await expect(isSessionValid(token, { ...fullEnv, AUTH_USERNAME: undefined })).resolves.toBe(
      false,
    );
  });
});

describe("sessionCookieOptions", () => {
  it("cookie 無法被 JavaScript 讀取、sameSite=lax、整個網站有效", () => {
    const expiresAt = new Date("2026-01-08T00:00:00Z");
    expect(sessionCookieOptions(expiresAt)).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });
  });
});
