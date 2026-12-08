import { randomBytes } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';
import { E2E_PASSWORD, E2E_USERNAME } from './e2e/credentials';
import { hashPassword } from './src/lib/password';

export default defineConfig({
  testDir: './e2e',
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // 測試專用的登入設定；金鑰每次隨機產生，不使用真正的帳號密碼。
    // 本機已經有伺服器在 3000 port 時會直接沿用（reuseExistingServer），那台伺服器需要使用相同的設定。
    env: {
      AUTH_USERNAME: E2E_USERNAME,
      AUTH_PASSWORD_HASH: hashPassword(E2E_PASSWORD),
      SESSION_SECRET: randomBytes(32).toString('base64'),
    },
  },
});
