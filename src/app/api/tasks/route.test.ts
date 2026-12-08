// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import * as collection from "./route";
import * as item from "./[id]/route";

const SECRET = "unit-test-session-secret-0123456789abcdef";

async function request(path: string, method: string, loggedIn: boolean) {
  const headers = new Headers();
  if (loggedIn) {
    const { token } = await createSessionToken("owner", SECRET);
    headers.set("cookie", `session=${token}`);
  }
  return new NextRequest(`http://localhost${path}`, { method, headers });
}

const handlers = [
  ["GET /api/tasks", collection.GET, "/api/tasks", "GET"],
  ["POST /api/tasks", collection.POST, "/api/tasks", "POST"],
  ["GET /api/tasks/1", item.GET, "/api/tasks/1", "GET"],
  ["PUT /api/tasks/1", item.PUT, "/api/tasks/1", "PUT"],
  ["DELETE /api/tasks/1", item.DELETE, "/api/tasks/1", "DELETE"],
] as const;

describe("任務 API 的登入檢查", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_USERNAME", "owner");
    vi.stubEnv("SESSION_SECRET", SECRET);
  });

  afterEach(() => vi.unstubAllEnvs());

  it.each(handlers)("[@sc-tasks-api-unauthenticated] 未登入時 %s 回 401 JSON", async (_label, handler, path, method) => {
    const response = await handler(await request(path, method, false));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });

  it.each(handlers)("已登入時 %s 通過檢查（功能尚未實作）", async (_label, handler, path, method) => {
    const response = await handler(await request(path, method, true));
    expect(response.status).toBe(501);
  });
});
