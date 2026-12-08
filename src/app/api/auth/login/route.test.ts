// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword } from "@/lib/password";
import { isSessionValid } from "@/lib/session";
import { POST } from "./route";

const USERNAME = "owner";
const PASSWORD = "a-long-random-test-password";
const SECRET = "unit-test-session-secret-0123456789abcdef";
let passwordHash: string;

beforeAll(() => {
  passwordHash = hashPassword(PASSWORD);
});

function loginRequest(body: unknown) {
  return new NextRequest("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_USERNAME", USERNAME);
    vi.stubEnv("AUTH_PASSWORD_HASH", passwordHash);
    vi.stubEnv("SESSION_SECRET", SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("[@sc-login-success] 帳號密碼正確時回 200，並發出有效的 httpOnly session cookie", async () => {
    const response = await POST(loginRequest({ username: USERNAME, password: PASSWORD }));
    expect(response.status).toBe(200);

    const cookie = response.cookies.get("session");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("lax");
    expect(cookie?.path).toBe("/");
    await expect(isSessionValid(cookie?.value)).resolves.toBe(true);
  });

  it("[@sc-login-wrong-password] 密碼錯誤時回 401「帳號或密碼錯誤」，不發出 cookie", async () => {
    const response = await POST(loginRequest({ username: USERNAME, password: "wrong" }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "帳號或密碼錯誤" });
    expect(response.cookies.get("session")).toBeUndefined();
  });

  it("[@sc-login-wrong-username] 帳號錯誤時回應與密碼錯誤相同", async () => {
    const response = await POST(loginRequest({ username: "someone", password: PASSWORD }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "帳號或密碼錯誤" });
    expect(response.cookies.get("session")).toBeUndefined();
  });

  it.each([
    ["缺少帳號", { password: PASSWORD }],
    ["缺少密碼", { username: USERNAME }],
    ["欄位是空字串", { username: "", password: "" }],
    ["欄位不是字串", { username: 1, password: true }],
    ["body 不是 JSON", "not json"],
  ])("[@sc-login-missing-fields] %s時回 400，不發出 cookie", async (_label, body) => {
    const response = await POST(loginRequest(body));
    expect(response.status).toBe(400);
    expect(response.cookies.get("session")).toBeUndefined();
  });

  it("[@sc-login-short-secret] SESSION_SECRET 太短時回 500、不發出 cookie", async () => {
    vi.stubEnv("SESSION_SECRET", "too-short");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await POST(loginRequest({ username: USERNAME, password: PASSWORD }));

    expect(response.status).toBe(500);
    expect(response.cookies.get("session")).toBeUndefined();
    const logged = log.mock.calls.flat().join(" ");
    expect(logged).toContain("SESSION_SECRET");
    expect(logged).not.toContain("too-short");
  });

  it.each(["AUTH_USERNAME", "AUTH_PASSWORD_HASH", "SESSION_SECRET"])(
    "[@sc-login-missing-config] 缺少 %s 時回 500、不發出 cookie，記錄缺少的名稱但不記錄設定值",
    async (name) => {
      vi.stubEnv(name, "");
      const log = vi.spyOn(console, "error").mockImplementation(() => {});

      const response = await POST(loginRequest({ username: USERNAME, password: PASSWORD }));

      expect(response.status).toBe(500);
      expect(response.cookies.get("session")).toBeUndefined();
      const logged = log.mock.calls.flat().join(" ");
      expect(logged).toContain(name);
      for (const value of [USERNAME, passwordHash, SECRET]) expect(logged).not.toContain(value);
    },
  );
});
