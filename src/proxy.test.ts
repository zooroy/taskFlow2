// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import { proxy } from "./proxy";

const SECRET = "unit-test-session-secret-0123456789abcdef";

async function request(path: string, loggedIn: boolean) {
  const headers = new Headers();
  if (loggedIn) {
    const { token } = await createSessionToken("owner", SECRET);
    headers.set("cookie", `session=${token}`);
  }
  return new NextRequest(`http://localhost${path}`, { headers });
}

describe("proxy", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_USERNAME", "owner");
    vi.stubEnv("SESSION_SECRET", SECRET);
  });

  afterEach(() => vi.unstubAllEnvs());

  it("[@sc-tasks-page-unauthenticated] 未登入打開 /tasks 時導到 /login", async () => {
    const response = await proxy(await request("/tasks", false));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
  });

  it("[@sc-tasks-page-authenticated] 已登入打開 /tasks 時放行", async () => {
    const response = await proxy(await request("/tasks", true));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it.each(["/api/tasks", "/api/tasks/123"])("[@sc-tasks-api-unauthenticated] 未登入呼叫 %s 時回 401 JSON", async (path) => {
    const response = await proxy(await request(path, false));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });

  it("[@sc-login-page-authenticated] 已登入打開 /login 時導到 /tasks", async () => {
    const response = await proxy(await request("/login", true));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/tasks");
  });

  it("未登入打開 /login 時放行", async () => {
    const response = await proxy(await request("/login", false));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});
