import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LogoutButton } from "./logout-button";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

describe("登出按鈕", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    push.mockReset();
    refresh.mockReset();
  });

  it("[@sc-logout] 呼叫登出 API 後導到 /login", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    render(<LogoutButton />);
    await userEvent.setup().click(screen.getByRole("button", { name: "登出" }));

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
    expect(push).toHaveBeenCalledWith("/login");
  });

  it.each([
    ["API 回應失敗", () => Promise.resolve(new Response(null, { status: 500 }))],
    ["網路錯誤", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("%s時不導向，顯示錯誤並可以重試", async (_label, fetchImpl) => {
    vi.stubGlobal("fetch", vi.fn(fetchImpl));

    render(<LogoutButton />);
    await userEvent.setup().click(screen.getByRole("button", { name: "登出" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("登出失敗，請再試一次");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "登出" })).toBeEnabled();
  });
});
