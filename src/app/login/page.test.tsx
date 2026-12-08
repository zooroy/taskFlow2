import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const fetchMock = vi.fn();

async function submit(username: string, password: string) {
  const user = userEvent.setup();
  render(<LoginPage />);
  await user.type(screen.getByLabelText("帳號"), username);
  await user.type(screen.getByLabelText("密碼"), password);
  await user.click(screen.getByRole("button", { name: "登入" }));
}

describe("登入頁", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    push.mockReset();
  });

  it("[@sc-login-page-success] 登入成功時送出帳號密碼並導到 /tasks", async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true }));

    await submit("owner", "secret-password");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ username: "owner", password: "secret-password" }),
      }),
    );
    expect(push).toHaveBeenCalledWith("/tasks");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("[@sc-login-page-failure] 帳號或密碼錯誤時停留在登入頁並顯示錯誤訊息", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "帳號或密碼錯誤" }, { status: 401 }));

    await submit("owner", "wrong");

    expect(await screen.findByRole("alert")).toHaveTextContent("帳號或密碼錯誤");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "登入" })).toBeEnabled();
  });

  it("網路錯誤時顯示通用錯誤訊息", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await submit("owner", "secret-password");

    expect(await screen.findByRole("alert")).toHaveTextContent("登入失敗，請稍後再試");
    expect(push).not.toHaveBeenCalled();
  });
});
