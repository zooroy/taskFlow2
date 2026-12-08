# Tasks

## 1. 依賴與設定

- [x] 1.1 安裝 `jose` 和 `server-only`，確認 `npm ls jose server-only` 列出兩者且 `npm run check` 通過
- [x] 1.2 新增 `.env.example`，列出 `AUTH_USERNAME`、`AUTH_PASSWORD_HASH`、`SESSION_SECRET`（不含真實值），註明密碼要夠長且隨機、`SESSION_SECRET` 的產生方式；確認 `git check-ignore .env.local` 有回應、`.env.example` 沒有被忽略

## 2. 密碼雜湊

- [x] 2.1 在 `src/lib/password.ts` 實作 scrypt 雜湊和 `verifyPassword`（格式含參數與 salt，用 `timingSafeEqual` 比對），並寫單元測試涵蓋正確密碼、錯誤密碼、格式錯誤的雜湊，確認 `npx vitest run` 通過
- [x] 2.2 新增 `scripts/hash-password.ts` 和 `npm run hash-password`，輸入密碼時不顯示在畫面上，印出 `AUTH_PASSWORD_HASH=...`；確認產生的雜湊能通過 `verifyPassword`，並在 README 寫出設定步驟

## 3. Session

- [x] 3.1 在 `src/lib/session.ts` 實作環境變數讀取（缺少時丟出錯誤並記錄缺少的名稱、不記錄值），寫單元測試確認缺少任一項時會失敗
- [x] 3.2 在 `src/lib/session.ts` 實作 session token 的簽發與驗證、cookie 設定（jose HS256、7 天到期、cookie 設定照 design），並在 `src/lib/auth.ts` 實作讀取 cookie 的 `verifySession()`，寫單元測試涵蓋有效、被竄改、已過期的 session，確認測試通過

## 4. 登入與登出 API

- [x] 4.1 實作 `POST /api/auth/login`：缺少欄位回 `400`、帳號或密碼錯誤回 `401`「帳號或密碼錯誤」、設定不完整回 `500`、成功時發出 session cookie；寫測試涵蓋這四種情況並通過
- [x] 4.2 新增 `POST /api/auth/logout`，清除 session cookie 並回 `204`；寫測試確認回應會讓 cookie 失效

## 5. 保護路由

- [x] 5.1 新增 `src/proxy.ts`：未登入打開 `/tasks` 導到 `/login`、未登入呼叫 `/api/tasks/**` 回 `401` JSON、已登入打開 `/login` 導到 `/tasks`；確認 `npm run build` 通過
- [x] 5.2 在 `/tasks` 頁面和 `/api/tasks`、`/api/tasks/[id]` 的 handler 加上 `verifySession()` 檢查（API 未登入回 `401`），確認 `npm run check` 通過

## 6. 登入頁

- [x] 6.1 實作 `/login` 表單：送出後成功導到 `/tasks`，失敗時停留並顯示「帳號或密碼錯誤」；用 Testing Library 寫元件測試涵蓋成功和失敗（mock `fetch`），確認測試通過
- [x] 6.2 在 `/tasks` 加上登出按鈕，呼叫登出 API 後導到 `/login`；手動在 `npm run dev` 確認可以登出

## 7. 整合驗證

- [x] 7.1 在 `playwright.config.ts` 的 `webServer.env` 設定測試專用的帳號、雜湊和金鑰；新增 E2E：`@smoke` 流程涵蓋未登入被導到 `/login`、登入成功到 `/tasks`、登出後被導回 `/login`，另一個測試確認未登入呼叫 `/api/tasks` 回 `401`；確認 `npm run test:e2e` 通過
- [x] 7.2 執行本機完整檢查：`npm run check`、`npx openspec validate --all --strict`，全部通過

## Workflow follow-up

- 用 acceptance-evidence 產生驗收報告
- Claude Code ↔ Codex 互審（cross-review）
- 互審和本機完整檢查都通過後 archive 這個 change，再 push 並開 PR
