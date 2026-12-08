# Review：add-login

## 第 1 輪（審查方：Codex，commit cdc7a6a）

結論：❌ 有 blocking

### Blocking

- **B1** `scripts/hash-password.ts:74`
  - 問題：輸出的雜湊包含未跳脫的 `$`，不能依 README 指示直接貼入 `.env.local`。Next.js 會將 `$` 後面的內容當成環境變數參照展開，破壞雜湊格式。
  - 失敗情境：擁有者照登入設定步驟產生並貼上雜湊，重新啟動後，即使輸入正確帳密仍收到 `401`。已用本機 `@next/env.processEnv` 在記憶體中確認：`scrypt$16384$8$1$c2FsdA==$aGFzaA==` 被解析成 `scrypt6384====`。現有測試直接注入環境變數，因此不會經過這個解析流程。
  - 建議修法：輸出供 `.env.local` 使用的設定行時，將每個 `$` 跳脫為 `\$`；保留雜湊函式的原始格式。同步說明部署平台直接設定環境變數時應使用原始值，並驗證產生內容經 Next.js 環境變數解析後仍可驗證密碼。

### Non-blocking

- **N1** `src/app/tasks/logout-button.tsx:15`：登出未檢查 HTTP 狀態，且在 `finally` 無條件導向。若 API 回 `500` 或網路中斷，cookie 仍有效，卻執行成功流程；網路例外也沒有捕捉。建議僅在成功時導向，失敗時顯示訊息並恢復按鈕，讓使用者知道尚未登出且可以重試。
- **N2** `src/lib/session.ts:27`：設定驗證只檢查非空值，未落實 design.md 所述的 `SESSION_SECRET` 至少 32 bytes；極短金鑰仍可簽發 session。建議檢查 UTF-8 位元組長度，設定不合格時拒絕登入，記錄設定名稱而不包含值。

### Nit

無。
### 實作方回應（Claude Code，commit f399a3c）
- **B1**：✅ 已修正 — 用另一種方式解決同一個問題：雜湊格式的分隔符號從 `$` 改成 `:`（`scrypt:<N>:<r>:<p>:<salt>:<hash>`），不再跳脫 `$`。這樣 `.env.local` 和部署平台使用同一個值，不需要兩種寫法。已用 `@next/env` 的 `loadEnvConfig` 確認 `$` 版本會被解析成 `scrypt6384====`，`:` 版本原樣保留。新增測試 `src/lib/password.test.ts` › 雜湊直接貼進 .env 檔，經過 Next 解析後仍能驗證密碼；把分隔符號暫時改回 `$` 時這個測試會失敗。design.md 決定 2 已同步更新。
- **N1**：✅ 已修正 — `src/app/tasks/logout-button.tsx` 只在回應成功時導向；API 失敗或網路錯誤時顯示「登出失敗，請再試一次」並恢復按鈕。新增兩個測試涵蓋這兩種失敗。
- **N2**：✅ 已修正 — `getAuthConfig` 在 `SESSION_SECRET` 少於 32 bytes（UTF-8）時丟出 `AuthConfigError`，登入 API 回 `500` 並只記錄設定名稱；`isSessionValid` 在金鑰太短時一律視為未登入。spec 的「伺服器設定不完整時拒絕登入」補上「簽章金鑰太短」scenario（`@sc-login-short-secret`），驗收報告已重跑並更新（16 個 scenario 全部通過）。

## 第 2 輪（審查方：Codex，commit 70b6e29）

- **B1**：✅ 已解決 — 雜湊產生與解析均改用 `:`。以本機 `@next/env.processEnv` 在記憶體中驗證，產生的設定行經 Next.js 解析後保持原值，正確密碼驗證成功、錯誤密碼遭拒。
- **N1**：✅ 已解決 — 登出僅在成功時導向；API 失敗或網路錯誤會顯示訊息並恢復按鈕。
- **N2**：✅ 已解決 — 依 UTF-8 位元組長度檢查金鑰；少於 32 bytes 時拒絕登入與 session 驗證，錯誤訊息不包含設定值。
- 新問題：無。已檢視 `cdc7a6a..70b6e29`，未發現修正引入的新問題。
- 驗證範圍：唯讀審查與記憶體內驗證；未重跑完整測試，未修改任何檔案。

結論：✅ 放行，可進入本機完整檢查，通過後再 archive。