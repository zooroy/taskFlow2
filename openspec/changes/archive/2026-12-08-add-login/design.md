# Design

## Context

骨架已經建立 `/login`、`/api/auth/login`、`src/lib/auth.ts` 的佔位檔；`src/proxy.ts` 在骨架階段因為 Next 要求必須匯出函式而沒有建立。專案沒有資料庫。動機見 proposal.md 的 Why，行為見 `specs/auth/spec.md`。

Next 16 官方驗證指南（`node_modules/next/dist/docs/01-app/02-guides/authentication.md`）建議三層：cookie session、Proxy 做樂觀檢查、Data Access Layer（DAL）做真正的檢查。本設計照這個架構，但因為只有一個使用者，全部不需要資料庫。

## Goals / Non-Goals

**Goals:**
- 不需要資料庫就能登入、維持登入狀態、保護路由
- 驗證邏輯集中在 `src/lib/`，方便之後的任務 CRUD 直接呼叫
- 新增的依賴越少越好

**Non-Goals:**
- 不保留讓多使用者擴充的抽象層（例如 user repository、角色）
- 不提供伺服器端撤銷 session 的方法（見 Risks）

## Decisions

### 1. 帳號和密碼雜湊放在環境變數
三個環境變數：`AUTH_USERNAME`、`AUTH_PASSWORD_HASH`、`SESSION_SECRET`。本機放在 `.env.local`（已被 `.gitignore` 的 `.env*` 排除），repo 只提交 `.env.example`。
- 為什麼：只有一個使用者，不值得為了一筆資料建立資料表
- 替代方案：存在資料庫的 users 表。之後要多使用者比較容易，但現在得先決定資料庫、寫 migration 和 seed

### 2. 密碼雜湊用 Node 內建的 `crypto.scrypt`
雜湊格式：`scrypt:<N>:<r>:<p>:<salt base64>:<hash base64>`，把參數一起存起來，之後調整參數不會讓舊的雜湊失效。分隔符號用 `:` 而不是常見的 `$`，因為 Next 讀取 `.env` 檔時會把 `$` 當成變數展開，雜湊貼進 `.env.local` 後會被破壞（互審 B1）。比對時用 `crypto.timingSafeEqual`。
- 為什麼：不用安裝套件；scrypt 是專為密碼設計、耗費記憶體的演算法
- 替代方案：`bcryptjs`。Next 官方指南的範例用 bcrypt，但要多一個依賴，對單一使用者沒有額外好處

`scripts/hash-password.ts` 讀取輸入的密碼（不顯示在畫面上），印出 `AUTH_PASSWORD_HASH=...` 這一行，透過 `npm run hash-password` 執行。

### 3. Session 用 `jose` 簽 JWT，存在 cookie
- 演算法 HS256，金鑰是 `SESSION_SECRET`（至少 32 bytes）；payload 只放 `sub`（帳號）和 `exp`（簽發時間加 7 天）
- Cookie 名稱 `session`，設定 `httpOnly`、`sameSite: lax`、`path: /`、`expires` 與 `exp` 相同；`NODE_ENV === "production"` 時加上 `secure`
- 為什麼：stateless，不需要資料庫；`jose` 是 Next 官方指南推薦的函式庫，可以在 Proxy 和 Node 執行環境中執行
- 替代方案：`iron-session`。也能用，但 API 和 jose 範例差得比較多；自己用 `crypto.createHmac` 簽章可以少一個依賴，但要自己處理格式和到期，容易出錯

### 4. 驗證邏輯集中在 `src/lib/` 的三個檔案
- `password.ts`：scrypt 雜湊和 `verifyPassword`。只依賴 `node:crypto`，所以雜湊 script 和 Playwright 設定也能直接使用
- `session.ts`：讀取環境變數（缺少時丟出錯誤並記錄缺少的名稱）、簽發和驗證 session token、cookie 名稱和設定、從 cookie 值判斷是否登入。不依賴 `next/headers`，所以 `proxy.ts`、Route Handler 和單元測試都能使用
- `auth.ts`：開頭加上 `import "server-only"`，提供給 Server Component 用的 `verifySession()`，透過 `cookies()` 讀取 cookie
- Route Handler 直接在 `NextResponse` 上設定或刪除 cookie，並從 `request.cookies` 讀取，這樣測試時可以直接呼叫 handler
- `/tasks` 頁面和 `/api/tasks` 的 handler 在讀取資料前都要檢查登入；這是真正的防線
- 專案啟用了 Cache Components：讀取 session 的部分要放在 `<Suspense>` 裡，`verifySession()` 也要先呼叫 `connection()`，因為驗證到期時間會用到現在時間，不能在 prerender 時執行
- 替代方案：全部放在 `auth.ts`。檔案比較少，但 `server-only` 和 `next/headers` 會讓 script、Proxy 和單元測試無法引用

### 5. `src/proxy.ts` 只做樂觀檢查
`matcher` 設定 `/tasks/:path*`、`/api/tasks/:path*`、`/login`。只驗證 cookie 的簽章和到期，不做其他事：
- `/tasks` 未登入 → 導到 `/login`
- `/api/tasks/**` 未登入 → 回 `401` 的 JSON `{ "error": "unauthorized" }`
- `/login` 已登入 → 導到 `/tasks`
- 為什麼：Next 官方指南說 Proxy 不應該是唯一防線；只做導向可以讓頁面不必每個都處理未登入的情況

### 6. 登入用 Route Handler，登入頁用 client component 呼叫
`/login` 是 client component，用 `fetch` 送 JSON 到 `POST /api/auth/login`，成功後 `router.push("/tasks")`，失敗時顯示 API 回傳的訊息。登出是 `POST /api/auth/logout`，回應 `204`。
- 為什麼：沿用骨架 design 決定的 Route Handler；有明確的 HTTP 介面，方便寫 E2E 和直接用 API 測試
- 替代方案：Server Actions。程式碼比較少，但跟骨架的決定不一致

### 7. 測試
- 單元測試（Vitest）：`verifyPassword`（正確、錯誤、格式錯誤）、session 簽發與驗證（有效、竄改、過期）、缺少環境變數
- E2E（Playwright）：一個 `@smoke` 流程涵蓋未登入被導到 `/login`、登入成功到 `/tasks`、登出後再被導走；另外一個測試確認未登入呼叫 `/api/tasks` 回 `401`
- E2E 需要的環境變數放在 `playwright.config.ts` 的 `webServer.env`，使用測試專用的帳號、雜湊和金鑰，不使用真實的密碼

## Risks / Trade-offs

- [沒有登入次數限制，可以被暴力猜密碼] → 使用者確認接受；在 `.env.example` 註明密碼要夠長且隨機。scrypt 本身也會拖慢每次嘗試
- [stateless session 無法從伺服器端撤銷] → 單人使用，真的需要時換掉 `SESSION_SECRET` 就能讓所有 session 失效
- [`SESSION_SECRET` 外洩時，可以偽造登入狀態] → 只放在環境變數，不進 git；`.env.example` 說明產生方式（例如 `openssl rand -base64 32`）
- [Proxy 和頁面各自驗證一次 JWT] → 驗證成本很低，換來每一層都不依賴前一層

## Migration Plan

部署前要設定三個環境變數，否則無法登入（按 spec 回 `500`）。沒有資料要遷移；回滾只要 revert 這個 change。
