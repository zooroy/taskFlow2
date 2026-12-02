# Design

## Context

Repo 目前只有 `openspec/`，沒有任何程式碼。這是個人練習專案，所以要選主流、文件齊全的做法，不考慮部署和規模。動機見 proposal.md 的 Why。

撰寫時 npm 上最新的版本是 Next.js 16.4.x 和 React 19.3.x，本機環境是 Node 26 和 npm 11。

## Goals / Non-Goals

**Goals:**
- 專案能安裝、能 build，目錄結構直接對應未來的功能（登入、任務 CRUD）
- 每個未來要寫邏輯的位置都已經有檔案，裡面用 TODO 說明預計放什麼

**Non-Goals:**
- 不實作任何頁面內容、API 回應、導向、登入或資料存取
- 不選定登入機制（session 或 JWT）和資料庫，也不安裝相關套件
- 不處理 UI 和樣式，不建立測試框架

## Decisions

### 1. 用 `create-next-app` 產生基底，再刪減
用官方 `create-next-app`（TypeScript、App Router、ESLint、`src/` 目錄、`@/*` import alias、不使用 Tailwind）產生專案，再刪掉範例內容。
- 為什麼：版本和設定跟官方一致，比手寫 `package.json`、`tsconfig.json` 更不容易出錯
- 替代方案：手寫所有設定檔。可以完整掌握每一行，但容易漏掉 Next 需要的設定

### 2. App Router 加 Route Handlers
頁面放在 `src/app/**/page.tsx`，API 放在 `src/app/api/**/route.ts`。
- 為什麼：App Router 是 Next 目前的標準寫法；Route Handlers 讓 CRUD 用明確的 HTTP 方法表達，邊界清楚
- 替代方案：Server Actions。表單操作寫起來比較少，但沒有明確的 HTTP 介面，比較不適合用來練習 CRUD API

### 3. 目錄結構

```
src/
+-- app/
|   +-- layout.tsx                最基本的 html 和 body
|   +-- page.tsx                  TODO：首頁
|   +-- login/page.tsx            TODO：登入頁
|   +-- tasks/page.tsx            TODO：任務列表和 CRUD
|   +-- api/
|       +-- auth/login/route.ts   TODO：POST 登入
|       +-- tasks/route.ts        TODO：GET 列表、POST 新增
|       +-- tasks/[id]/route.ts   TODO：GET、PUT、DELETE 單一任務
+-- lib/
|   +-- auth.ts                   TODO：登入、session 或 token
|   +-- db.ts                     TODO：資料存取
+-- proxy.ts                      TODO：保護 /tasks 和 /api/tasks
```

### 4. 佔位檔案只放最低限度的程式碼
- `page.tsx`：Next 要求頁面一定要有 default export，否則 build 會失敗。所以只放 TODO 註解，加上一個回傳 `null` 的 default export 元件
- `route.ts`、`lib/*.ts`、`proxy.ts`：只放 TODO 註解，加上 `export {}`。`export {}` 讓 TypeScript 把檔案當成 module，避免在 `isolatedModules` 設定下被當成全域 script 而報錯。這些檔案不匯出任何 handler 或函式
- `proxy.ts` 用 Next 16 的新檔名（取代 `middleware.ts`）。因為它沒有匯出 `proxy` 函式，實作時如果 Next 不接受這種空檔案，就改成只在檔案裡留註解、或暫時不建立這個檔案，並把結果記錄在 tasks 裡
- 為什麼：符合「只有結構」的範圍，所有行為都留給後續的 change 定義

## Risks / Trade-offs

- [`create-next-app` 產生的內容會隨版本變動] → 依照實作時實際產生的檔案刪減，以 `npm run build` 能通過作為標準
- [不匯出 handler 的 `route.ts` 或 `proxy.ts` 可能在 build 時被 Next 拒絕] → 實作時以 `npm run build` 確認；如果被拒絕，該檔案改成只留註解的最小可行版本，並在 tasks 裡記錄原因
- [佔位檔案沒有行為，造訪頁面只會看到空白] → 這是刻意的，骨架階段不驗證任何行為
