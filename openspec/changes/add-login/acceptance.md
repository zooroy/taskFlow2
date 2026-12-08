# 驗收報告：add-login

- 結論：✅ 通過
- tier：side
- commit：互審第 1 輪修正後（本報告和修正在同一個 commit；第一版報告的 commit 是 cdc7a6a）
- 時間：2026-12-08 16:39
- 結果：16 個 scenario 全部有測試涵蓋且通過；unit 37 個、e2e 4 個，沒有失敗
- 與第一版的差異：互審 N2 新增「簽章金鑰太短」scenario（`@sc-login-short-secret`）

## Scenario 對應

| Scenario | 層級 | 測試 | 結果 | 證據 |
|---|---|---|---|---|
| 擁有者可以用帳號密碼登入 › 帳號密碼正確 | unit | `src/app/api/auth/login/route.test.ts` › 帳號密碼正確時回 200，並發出有效的 httpOnly session cookie | ✅ | 1/1 通過 |
| 擁有者可以用帳號密碼登入 › 密碼錯誤 | unit | `src/app/api/auth/login/route.test.ts` › 密碼錯誤時回 401「帳號或密碼錯誤」，不發出 cookie | ✅ | 1/1 通過 |
| 擁有者可以用帳號密碼登入 › 帳號錯誤 | unit | `src/app/api/auth/login/route.test.ts` › 帳號錯誤時回應與密碼錯誤相同 | ✅ | 1/1 通過 |
| 擁有者可以用帳號密碼登入 › 缺少欄位 | unit | `src/app/api/auth/login/route.test.ts` › %s時回 400，不發出 cookie | ✅ | 5/5 通過（缺帳號、缺密碼、空字串、非字串、非 JSON） |
| 伺服器設定不完整時拒絕登入 › 缺少設定 | unit | `src/app/api/auth/login/route.test.ts` › 缺少 %s 時回 500…；`src/lib/session.test.ts` › getAuthConfig | ✅ | 7/7 通過（三個變數各自缺少；記錄只含名稱、不含值） |
| 伺服器設定不完整時拒絕登入 › 簽章金鑰太短 | unit | `src/app/api/auth/login/route.test.ts` › SESSION_SECRET 太短時回 500…；`src/lib/session.test.ts` › SESSION_SECRET 少於／剛好 32 bytes | ✅ | 4/4 通過（含剛好 32 bytes 的邊界） |
| 登入狀態保存在受保護的 cookie › cookie 被竄改 | unit | `src/lib/session.test.ts` › 內容被竄改時失效 | ✅ | 1/1 通過 |
| 登入狀態 7 天後失效 › 7 天內 | unit | `src/lib/session.test.ts` › 剛簽發的 token 有效、7 天內仍然有效 | ✅ | 2/2 通過 |
| 登入狀態 7 天後失效 › 超過 7 天 | unit | `src/lib/session.test.ts` › 超過 7 天就失效 | ✅ | 1/1 通過 |
| 擁有者可以登出 › 登出 | e2e、unit | `e2e/auth.spec.ts` › 未登入被導到登入頁，登入後進入任務頁，登出後再被導回；`logout/route.test.ts`；`logout-button.test.tsx` | ✅ | e2e 1/1、unit 2/2 通過（登出失敗時的處理另有測試，不屬於 scenario） |
| 未登入時無法使用任務頁面 › 未登入打開任務頁 | e2e、unit | `e2e/auth.spec.ts` › 同上流程；`src/proxy.test.ts` | ✅ | e2e 1/1、unit 1/1 通過 |
| 未登入時無法使用任務頁面 › 已登入打開任務頁 | e2e、unit | `e2e/auth.spec.ts` › 同上流程；`src/proxy.test.ts` | ✅ | e2e 1/1、unit 1/1 通過 |
| 未登入時無法使用任務 API › 未登入呼叫任務 API | e2e、unit | `e2e/auth.spec.ts` › 未登入呼叫任務 API 回 401；`src/proxy.test.ts`；`src/app/api/tasks/route.test.ts` | ✅ | e2e 1/1、unit 7/7 通過（GET/POST/PUT/DELETE） |
| 登入頁依登入狀態導向 › 已登入打開登入頁 | e2e、unit | `e2e/auth.spec.ts` › 已登入時打開登入頁會導到任務頁；`src/proxy.test.ts` | ✅ | e2e 1/1、unit 1/1 通過 |
| 登入頁依登入狀態導向 › 從登入頁登入成功 | e2e、unit | `e2e/auth.spec.ts` › 同上流程；`src/app/login/page.test.tsx` | ✅ | e2e 1/1、unit 1/1 通過 |
| 登入頁依登入狀態導向 › 從登入頁登入失敗 | e2e、unit | `e2e/auth.spec.ts` › 密碼錯誤時停留在登入頁並顯示錯誤訊息；`src/app/login/page.test.tsx` | ✅ | e2e 1/1、unit 1/1 通過 |

side tier 不要求截圖；e2e 失敗時的截圖和 trace 由 Playwright 存在 `test-results/`。

## 未自動化的部分

- `npm run hash-password` 的互動模式（輸入時不顯示密碼）需要真實終端機，沒有自動測試；從 stdin 傳入的方式已手動確認可以產生能通過 `verifyPassword` 的雜湊。這不屬於任何 spec scenario。

## 重現指令

```bash
npx vitest run -t "@sc-" --reporter=default --reporter=json --outputFile=acceptance-results/unit.json

CI=1 PLAYWRIGHT_JSON_OUTPUT_NAME=acceptance-results/e2e.json \
  npx playwright test --grep "@sc-" --reporter=list,json
```
