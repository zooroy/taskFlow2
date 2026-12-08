// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "./session";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const cookieValue = vi.hoisted(() => ({ current: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "session" && cookieValue.current !== undefined
        ? { name, value: cookieValue.current }
        : undefined,
  }),
}));

const SECRET = "unit-test-session-secret-0123456789abcdef";

describe("verifySession", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_USERNAME", "owner");
    vi.stubEnv("SESSION_SECRET", SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    cookieValue.current = undefined;
  });

  it("cookie 裡有有效的 session 時回傳 true", async () => {
    cookieValue.current = (await createSessionToken("owner", SECRET)).token;
    const { verifySession } = await import("./auth");
    await expect(verifySession()).resolves.toBe(true);
  });

  it("沒有 cookie 時回傳 false", async () => {
    const { verifySession } = await import("./auth");
    await expect(verifySession()).resolves.toBe(false);
  });
});
