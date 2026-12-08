// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvConfig, resetEnv } from "@next/env";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password", () => {
  it("正確的密碼可以通過驗證", async () => {
    const stored = hashPassword("correct horse battery staple");
    await expect(verifyPassword("correct horse battery staple", stored)).resolves.toBe(true);
  });

  it("錯誤的密碼無法通過驗證", async () => {
    const stored = hashPassword("correct horse battery staple");
    await expect(verifyPassword("wrong password", stored)).resolves.toBe(false);
  });

  it("同一個密碼每次產生的雜湊都不同（salt 是隨機的）", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });

  it("雜湊格式包含演算法、參數、salt 和雜湊值", () => {
    expect(hashPassword("x")).toMatch(/^scrypt:16384:8:1:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/);
  });

  it.each([
    ["空字串", ""],
    ["明文密碼", "correct horse battery staple"],
    ["欄位數量不對", "scrypt:16384:8:1:c2FsdA=="],
    ["演算法不是 scrypt", "bcrypt:16384:8:1:c2FsdA==:aGFzaA=="],
    ["參數不是數字", "scrypt:abc:8:1:c2FsdA==:aGFzaA=="],
    ["N 不是 2 的次方", "scrypt:1000:8:1:c2FsdA==:aGFzaA=="],
    ["salt 是空的", "scrypt:16384:8:1::aGFzaA=="],
  ])("格式錯誤的雜湊（%s）回傳 false", async (_label, stored) => {
    await expect(verifyPassword("correct horse battery staple", stored)).resolves.toBe(false);
  });

  it("雜湊直接貼進 .env 檔，經過 Next 解析後仍能驗證密碼", async () => {
    const dir = mkdtempSync(join(tmpdir(), "taskflow-env-"));
    try {
      const stored = hashPassword("correct horse battery staple");
      // NODE_ENV=test 時 Next 不讀 .env.local，所以寫進 .env；兩者用同一個解析器。
      writeFileSync(join(dir, ".env"), `AUTH_PASSWORD_HASH=${stored}\n`);
      const { combinedEnv } = loadEnvConfig(dir, true, { info: () => {}, error: () => {} }, true);
      expect(combinedEnv.AUTH_PASSWORD_HASH).toBe(stored);
      await expect(
        verifyPassword("correct horse battery staple", combinedEnv.AUTH_PASSWORD_HASH!),
      ).resolves.toBe(true);
    } finally {
      // loadEnvConfig 會寫入 process.env，結束後還原。
      resetEnv();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
