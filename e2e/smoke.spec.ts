import { test, expect } from '@playwright/test';

test('首頁可以開啟', { tag: ['@smoke'] }, async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.ok()).toBeTruthy();
});
