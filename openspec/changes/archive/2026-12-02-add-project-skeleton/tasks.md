# Tasks

## 1. 專案基底

- [x] 1.1 用 `create-next-app`（TypeScript、App Router、ESLint、`src/` 目錄、`@/*` alias、不使用 Tailwind）產生專案。repo 已經有 `openspec/`，可能會讓工具拒絕在這裡建立專案，所以先在暫存目錄產生，再把檔案搬進 repo 根目錄。驗證：根目錄有 `package.json`、`tsconfig.json`、`next.config.ts`、`.gitignore`，`openspec/` 沒被動到
- [x] 1.2 檢查 `package.json`：依賴只有 next、react、react-dom，devDependencies 只有 typescript、`@types/*` 和 eslint 相關套件，scripts 包含 `dev`、`build`、`start`、`lint`。驗證：`npm install` 成功
- [x] 1.3 刪掉範例內容（預設首頁的內容、範例圖片和 SVG、多餘的 CSS），`layout.tsx` 只保留最基本的 html 和 body。驗證：`public/` 裡沒有範例素材，`src/app/` 裡沒有範例 UI

## 2. 佔位檔案

- [x] 2.1 頁面：`src/app/page.tsx`、`src/app/login/page.tsx`、`src/app/tasks/page.tsx`，只放 TODO 註解和回傳 `null` 的 default export。驗證：三個檔案都存在
- [x] 2.2 API：`src/app/api/auth/login/route.ts`、`src/app/api/tasks/route.ts`、`src/app/api/tasks/[id]/route.ts`，只放寫明預計支援哪些 HTTP 方法的 TODO 註解，加上 `export {}`。驗證：三個檔案都存在，沒有匯出任何 handler
- [x] 2.3 模組：`src/lib/auth.ts`、`src/lib/db.ts`、`src/proxy.ts`，只放 TODO 註解，加上 `export {}`，並註明登入機制和儲存方式要在後續的 change 決定。驗證：三個檔案都存在，沒有匯出任何邏輯（調整：`src/proxy.ts` 未建立，見 3.1 記錄）

## 3. 確認可以建置

- [x] 3.1 執行 `npm run lint` 和 `npm run build`。驗證：兩個指令都以 exit code 0 結束；如果某個佔位檔案被 Next 拒絕，照 design.md 第 4 節調整，並在這裡記錄
  - 記錄：`src/proxy.ts` 只放 `export {}` 時，build 失敗，錯誤為 "Proxy is missing expected function export name"（Next 16 要求 proxy 必須匯出函式）。依 design.md 第 4 節的退路，骨架階段不建立此檔，相關 TODO 移到 `src/lib/auth.ts`，留到登入的 change 再新增
