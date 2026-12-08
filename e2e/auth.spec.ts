import { test, expect, type Page } from '@playwright/test';
import { E2E_PASSWORD, E2E_USERNAME } from './credentials';

async function login(page: Page, password = E2E_PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('帳號').fill(E2E_USERNAME);
  await page.getByLabel('密碼').fill(password);
  await page.getByRole('button', { name: '登入' }).click();
}

test('未登入被導到登入頁，登入後進入任務頁，登出後再被導回', { tag: ['@smoke', '@sc-logout', '@sc-tasks-page-unauthenticated', '@sc-tasks-page-authenticated', '@sc-login-page-success'] }, async ({ page }) => {
  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/login$/);

  await login(page);
  await expect(page).toHaveURL(/\/tasks$/);
  await expect(page.getByRole('heading', { name: '任務' })).toBeVisible();

  await page.getByRole('button', { name: '登出' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/login$/);
});

test('密碼錯誤時停留在登入頁並顯示錯誤訊息', { tag: ['@sc-login-page-failure'] }, async ({ page }) => {
  await login(page, 'wrong-password');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('帳號或密碼錯誤');
  await expect(page).toHaveURL(/\/login$/);
});

test('已登入時打開登入頁會導到任務頁', { tag: ['@sc-login-page-authenticated'] }, async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL(/\/tasks$/);

  await page.goto('/login');
  await expect(page).toHaveURL(/\/tasks$/);
});

test('未登入呼叫任務 API 回 401', { tag: ['@sc-tasks-api-unauthenticated'] }, async ({ request }) => {
  for (const path of ['/api/tasks', '/api/tasks/1']) {
    const response = await request.get(path);
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: 'unauthorized' });
  }
});
