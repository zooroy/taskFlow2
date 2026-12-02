---
name: "acceptance-evidence"
description: "實作完一個 change 後，把 spec 的 scenario 對應到測試、只跑相關測試，並產生 Markdown 驗收報告；支援 OpenSpec，也能用在其他 spec 格式。"
---

# acceptance-evidence

回答一個問題：**這次 change 的每個 scenario，是不是都有測試證明它做到了？** 並留下給人看的證據。

在流程中的位置：實作（Apply）完成之後、互審之前。互審的人可以直接看報告，不用自己推敲測試涵蓋了什麼。

## 原則

1. **不為了過關而改測試**：測試失敗就回報失敗，不要改弱 assertion、加 skip 或刪掉測試。
2. **只跑相關的測試**：用標籤挑出這次 scenario 對應的測試，不跑整套。完整測試交給 CI。
3. **不綁定 OpenSpec**：有 OpenSpec 就讀它的格式；沒有的話，從使用者指定的 spec 檔或驗收條件讀。
4. **依 tier 決定嚴格程度**：tier 看 `package.json` 的 `qa.tier`，沒寫就當 `side`。

| | `side` | `production` |
|---|---|---|
| 沒有測試的 scenario | 允許，報告裡標為「未涵蓋」 | 不允許；只能補測試，或標為「人工驗證」並寫明原因 |
| 要不要留截圖 | 不用 | e2e 層級的 scenario 要有 |
| 報告結論 | 有失敗就不通過 | 有失敗、或有未涵蓋就不通過 |

---

## 步驟

### 1. 找出這次的 scenario

**有 `openspec/` 時**

- 找 `openspec/changes/` 底下還沒 archive 的 change（排除 `archive/`）。只有一個就用它，有多個就問使用者。
- 讀 `openspec/changes/<change>/specs/**/spec.md`。
  - `## ADDED Requirements` 和 `## MODIFIED Requirements` 底下的 `#### Scenario:` 都要驗收。
  - `## REMOVED Requirements` 不用驗收，但要確認對應的舊測試有被移除或更新。
  - 每個 scenario 記下：所屬的 capability、requirement、scenario 名稱，以及 WHEN / THEN 內容。

**沒有 OpenSpec 時**

- 問使用者 spec 或驗收條件在哪裡。可以是任何含有 `Scenario:`、Given / When / Then，或驗收條件清單的檔案。
- 使用者也可以直接在對話中列出驗收條件。

### 2. 幫每個 scenario 取標籤

格式是 `@sc-<簡短英文 slug>`，例如 `@sc-login-success`、`@sc-login-wrong-password`。

- 同一個 scenario 永遠用同一個標籤。先搜尋測試裡有沒有已經用過的標籤，有就沿用。
- MODIFIED 的 scenario 沿用舊標籤。

### 3. 決定每個 scenario 用哪一層測試驗證

| 層級 | 適合的 scenario | 標籤寫法 |
|---|---|---|
| **e2e**（Playwright） | 使用者看得到的操作流程、畫面結果 | `test('…', { tag: ['@sc-login-success'] }, async …)` |
| **unit / integration**（Vitest 或 Jest） | 商業邏輯、API 行為、資料處理 | 測試名稱包含標籤，例如 `it('[@sc-price-rounding] …')` |
| **人工驗證** | 實在很難自動化，例如硬體、教學流程、第三方登入 | 不用標籤，報告裡寫明原因和驗證方式 |

專案的重要流程也可以同時加 `@smoke`，讓 side 專案的 CI 跑到。

### 4. 對應現有測試，列出缺口

在測試檔裡搜尋每個標籤，得到三種結果：

- **已對應**：找到帶有標籤的測試。
- **可能對應**：有測試內容看起來就是在驗這個 scenario，但沒有標籤。提議幫它加上標籤，使用者同意才改。
- **未涵蓋**：找不到任何對應的測試。

把對應表列給使用者看。有未涵蓋的 scenario 時：

- `production`：問要補測試，還是標為人工驗證。補測試時照第 3 步的層級和標籤寫法，測試要照 scenario 的 WHEN / THEN 寫，不是照實作寫。
- `side`：問要不要補；不補就在報告標為未涵蓋。

### 5. 只跑對應的測試

報告放在哪裡（以下稱為 `<報告目錄>`）：

- 有 OpenSpec：`openspec/changes/<change>/`，報告會跟著 change 一起被 archive，留下歷史紀錄。
- 沒有 OpenSpec：`docs/acceptance/`。

執行結果（JSON、截圖）放在 `acceptance-results/`，確認它在 `.gitignore` 裡，不進 git。

**e2e**

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=acceptance-results/e2e.json \
  npx playwright test --grep "@sc-login-success|@sc-login-wrong-password" --reporter=list,json
```

`production` 的 e2e scenario 要有截圖。做法：在測試最後一個 assertion 之後加上

```ts
await testInfo.attach('evidence', { body: await page.screenshot(), contentType: 'image/png' });
```

測試裡沒有的話，提議加上，使用者同意才改。

**unit / integration**

```bash
npx vitest run -t "@sc-price-rounding|@sc-tax-included" --reporter=default --reporter=json --outputFile=acceptance-results/unit.json
```

用 Jest 就換成 `npx jest -t "…" --json --outputFile=acceptance-results/unit.json`。

需要資料庫的測試，先確認本機資料庫有在跑；沒有的話告知使用者，不要當成測試失敗。

### 6. 產生驗收報告

從 JSON 結果整理出每個 scenario 的結果，寫成 `<報告目錄>/acceptance.md`（沒有 OpenSpec 時檔名用 `<功能名稱>.md`）：

```markdown
# 驗收報告：<change 名稱>

- 結論：✅ 通過／❌ 未通過
- tier：side／production
- commit：<git rev-parse --short HEAD>
- 時間：<執行時間>

## Scenario 對應

| Scenario | 層級 | 測試 | 結果 | 證據 |
|---|---|---|---|---|
| <requirement> › <scenario> | e2e | `tests/login.spec.ts` › 登入成功 | ✅ | 截圖 |
| … | unit | … | ❌ | 錯誤訊息簡述 |
| … | 人工驗證 | — | ⏳ | 原因與驗證方式 |
| … | — | — | ⚠️ 未涵蓋 | — |

## 重現指令

<第 5 步實際跑的指令>
```

- 成功的測試，證據欄寫截圖檔名（截圖本身不進 git，由 CI 的 artifacts 保存）。
- 失敗的測試，證據欄寫一句錯誤重點。
- 依開頭那張 tier 表決定結論。

### 7. 收尾

- 結論通過：告訴使用者可以進入互審。
- 結論不通過：列出失敗或未涵蓋的 scenario，停在這裡，等使用者決定怎麼處理。
- 已經有 PR 的話，問要不要把「Scenario 對應」那張表貼到 PR 說明。使用者同意才用 `gh pr edit` 修改。
- 如果 `openspec validate` 因為 change 資料夾裡多了 `acceptance.md` 而報錯，改放到 `docs/acceptance/<change>.md`。