# Proposal

## Why

taskFlow2 目前是空的 repo，只有 OpenSpec 的設定。目標是做一個簡易的任務管理工具：使用者登入後可以新增、查看、修改、刪除自己的任務。在寫任何功能之前，先把 Next.js 專案的結構建好，把頁面、API 和模組的位置定下來，之後的 change 再一個一個填入邏輯。

## What Changes

- 新增 `package.json`，依賴只放 Next.js、React、TypeScript 和型別定義，並提供 `dev`、`build`、`start`、`lint` 等 scripts
- 新增 Next.js App Router 的專案結構和 TypeScript 設定
- 為未來的功能建立佔位檔案，只放 TODO 註解，不寫任何邏輯：
  - 頁面：`/`、`/login`、`/tasks`
  - API：`/api/auth/login`、`/api/tasks`、`/api/tasks/[id]`
  - 模組：`lib/auth.ts`、`lib/db.ts`、`proxy.ts`
- 明確延後：所有頁面和 API 的行為、登入機制（session 或 JWT）、資料儲存方式，以及任何驗證或資料庫套件

## Capabilities

### New Capabilities
（無）

### Modified Capabilities
（無）

這次只建立專案結構，沒有任何對外可觀察的行為，所以不寫 spec（`.openspec.yaml` 已設定 `skip_specs: true`）。頁面和 API 的行為會在後續的登入和任務 change 中定義。

## Impact

- 新增檔案：`package.json`、`tsconfig.json`、`next.config.ts`、`.gitignore`，以及 `src/` 底下的佔位檔案
- 新增依賴：`next`、`react`、`react-dom`、`typescript`、`@types/*`，以及 ESLint 設定
- 沒有現有程式碼或 API 會受影響（這是全新專案）
