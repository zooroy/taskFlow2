// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("POST /api/auth/logout", () => {
  it("[@sc-logout] 回 204，並讓 session cookie 立即失效", async () => {
    const response = await POST();
    expect(response.status).toBe(204);

    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/^session=;/);
    expect(setCookie).toMatch(/Max-Age=0/i);
    expect(setCookie).toMatch(/Path=\//i);
    expect(setCookie).toMatch(/HttpOnly/i);
  });
});
