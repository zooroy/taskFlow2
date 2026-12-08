# Proposal

## Why

taskFlow 只有一個使用者（擁有者本人），但目前任何人都能打開 `/tasks` 和 `/api/tasks`。在做任務功能之前，先加上登入，讓只有擁有者能使用；做法要盡量簡單，不為了單人使用建立帳號系統或資料庫。

## What Changes

- 新增登入頁 `/login`：輸入帳號和密碼，成功後導到 `/tasks`；已登入時打開 `/login` 會直接導到 `/tasks`
- 新增 `POST /api/auth/login`：比對環境變數裡的帳號和密碼雜湊，成功就發出 session cookie；失敗統一回「帳號或密碼錯誤」
- 新增 `POST /api/auth/logout`：清掉 session cookie
- 保護路由：未登入時打開 `/tasks` 會導到 `/login`，呼叫 `/api/tasks`（含 `/api/tasks/[id]`）會回 `401`
- 新增產生密碼雜湊的 script，以及列出所需環境變數的 `.env.example`
- 明確不做：註冊、多使用者、資料庫、登入次數限制、`/tasks` 的實際內容

## Capabilities

### New Capabilities
- `auth`: 單一擁有者的登入、登出、session 有效期，以及受保護路由對未登入請求的處理

### Modified Capabilities
（無）

## Impact

- 修改佔位檔：`src/app/login/page.tsx`、`src/app/api/auth/login/route.ts`、`src/lib/auth.ts`
- 新增檔案：`src/app/api/auth/logout/route.ts`、`src/proxy.ts`、密碼雜湊 script、`.env.example`
- 新增依賴：`jose`（簽發和驗證 session）
- 新增環境變數：帳號、密碼雜湊、session 簽章金鑰；沒有設定時無法登入
- `/tasks` 和 `/api/tasks` 從公開變成需要登入；目前它們還沒有內容，所以不影響現有功能
