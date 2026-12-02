---
name: "cross-review"
description: "Claude Code ↔ Codex 互審：在 Claude Code 執行時自動用 codex exec 請 Codex 審查；依固定清單分 blocking/non-blocking/nit，實作方逐條修正或反駁，最多 2 輪，未解決交給人決定。"
---

# cross-review

兩個 agent 互審同一個 change。預設分工：

- **實作方**：Claude Code（寫程式、修正、回應）
- **審查方**：Codex（只審查，不改程式碼）

## 先判斷自己是誰

- **在 Claude Code 裡執行** → 用「調度模式」：你是實作方，審查一律用 `codex exec` 交給 Codex。**絕對不要自己當審查方**，自己審自己的程式碼就失去互審的意義。
- **在 Codex 裡執行**（使用者直接叫用，或被 `codex exec` 呼叫）→ 你是審查方，照「審查方」的章節做。提示裡會說明是第幾輪；沒說的話，`review.md` 還不存在就是第 1 輪，已有實作方回應就是第 2 輪。

在流程中的位置：`acceptance-evidence` 產生驗收報告之後、本機完整檢查和 archive 之前。

## 紀錄檔 review.md

每一輪的審查、回應和結果都寫在同一份 `review.md`：

- 有 OpenSpec：`openspec/changes/<change>/review.md`（跟 `acceptance.md` 放一起，archive 時一起保存）。
- 沒有 OpenSpec：`docs/reviews/<分支名稱>.md`。
- `openspec validate` 若因為多出來的檔案報錯，改放到 `docs/reviews/<change>.md`。

---

## 調度模式（在 Claude Code 裡執行）

使用者只要在 Claude Code 打一次 cross-review，就自動跑完整個互審。

### 0. 前置檢查

- `command -v codex` 找不到，或 `codex exec` 回報未登入 → 告訴使用者安裝並執行 `codex login`，**停在這裡**，不要改成自己審查。
- 工作區有還沒 commit 的改動時，先問使用者要不要 commit。審查和第 2 輪的比對都以 commit 為準。
- 先自己判斷「審查方：第 1 輪」第 2 步的跳過條件。符合就告訴使用者，不呼叫 Codex，節省額度。

### 1. 請 Codex 做第 1 輪

```bash
codex exec --sandbox read-only -o /tmp/cross-review-round1.md \
  "使用 cross-review skill，以『審查方：第 1 輪』審查目前分支相對 origin/main 的改動。change：<change 名稱>，commit：<sha>。你在唯讀沙盒裡，不要修改任何檔案；只輸出要寫進 review.md 的那一段 Markdown。找不到 cross-review skill 就只輸出『SKILL_NOT_FOUND』。"
```

- `codex exec` 可能要跑好幾分鐘，給足夠的 timeout，不要中途打斷。
- 檢查輸出：
  - 是 `SKILL_NOT_FOUND` → 告訴使用者把這份 SKILL.md 放到 `~/.codex/skills/cross-review/SKILL.md` 並重新啟動 Codex，停在這裡。
  - 沒有「## 第 1 輪」標題或「結論」那行 → 重跑一次；還是不對就把原始輸出給使用者看，停在這裡。
- 把輸出原封不動寫進 `review.md`（檔案不存在就先加上 `# Review：<change 名稱>` 標題）。**不要修改、刪減或重新分級 Codex 的意見。**
- 向使用者回報：結論和 blocking 數量。

### 2. 沒有 blocking → 結束

告訴使用者可以進入本機完整檢查和 archive。

### 3. 有 blocking → 照「實作方：回應」處理

處理完、重跑檢查通過後，commit 修正（訊息例如 `fix: address review B1, B2`），再把回應寫進 `review.md`。遇到 spec 本身有問題時，照規則先停下來問使用者。

### 4. 請 Codex 做第 2 輪

```bash
codex exec --sandbox read-only -o /tmp/cross-review-round2.md \
  "使用 cross-review skill，以『審查方：第 2 輪』審查。review 紀錄在 <review.md 路徑>，第 1 輪 commit：<sha1>，目前 commit：<sha2>。你在唯讀沙盒裡，不要修改任何檔案；只輸出要寫進 review.md 的那一段 Markdown。"
```

輸出檢查和寫入方式同第 1 輪（標題是「## 第 2 輪」）。

### 5. 收尾

- 結論放行 → 告訴使用者可以進入本機完整檢查和 archive。
- 還有 blocking → 不要開第 3 輪，照「交由使用者決定」整理給使用者。

---

## 共同規則

- **最多 2 輪**。第 2 輪後還有 blocking，或雙方對某條 blocking 有爭議，就停下來交給使用者決定。
- **只有 blocking 會擋住流程**。non-blocking 和 nit 記下來即可。
- **審查方不改程式碼**，只能在意見裡附建議的修法。由實作方修改，審查方才能在第 2 輪客觀驗收。
- **實作方不改審查意見**：只能在回應裡修正或反駁，不能刪改、降級審查方寫的內容。
- tier 看 `package.json` 的 `qa.tier`，沒寫就當 `side`。

---

## 審查方：第 1 輪

### 1. 收集資料

- diff：`git diff origin/main...HEAD`（基準分支不是 main 時依實際情況調整），並記下目前的 commit：`git rev-parse --short HEAD`。
- spec：有 OpenSpec 就讀這次 change 的 proposal 和 `specs/**/spec.md`；沒有就問使用者需求在哪。
- 驗收報告：`acceptance.md`（有的話）。
- 專案規則：`AGENTS.md`。

### 2. 先判斷要不要審

`side` 專案，diff 小於 50 行，或只改文件、設定時，依規則可以跳過。告訴使用者「符合跳過條件」，除非使用者要求照審，否則在 `review.md` 記一行「符合跳過條件，未審查」就結束。

### 3. 不用看的東西（已有工具處理）

格式、lint、型別、測試有沒有通過、已知漏洞、secret 外洩、scenario 有沒有對應的測試。這些交給 CI、pre-commit 和 `acceptance-evidence`，**不要寫成意見**。

### 4. 檢查清單

依序檢查，重要的在前：

1. **符不符合 spec**：每個 requirement 都有實作？有沒有多做 spec 沒要求的東西？
2. **邊界情況與錯誤處理**：空值、失敗、逾時、重複請求、權限不足時會怎樣？
3. **安全邏輯**：權限檢查有沒有漏、使用者輸入有沒有驗證、有沒有把不該給的資料回傳。
4. **測試品質**：測試是照 scenario 寫還是照實作寫？有沒有永遠不會失敗的測試？
5. **設計與複雜度**：放在這裡對嗎？有沒有更簡單的寫法？有沒有過度設計？
6. **可讀性**：命名有沒有表達意圖？註解解釋的是「為什麼」嗎？

另外特別注意 AI 寫的程式碼常見的問題：

- **憑空捏造的 API**：呼叫了套件裡不存在的函式或參數。不確定就查 `node_modules` 裡的型別定義。
- **範圍外的改動**：順手改了不相關的檔案或格式。
- **偷偷削弱測試**：刪掉測試、放寬 assertion、加上 skip。這類一律是 blocking。
- **重複造輪子**：專案裡已有的工具函式，又寫了一份新的。

### 5. 分級

| 等級 | 意思 | 條件 |
|---|---|---|
| **blocking** | 必須修才能放行 | 要寫出位置、**具體的失敗情境**（什麼輸入或狀況下會出什麼錯）、建議修法。寫不出具體失敗情境就降級為 non-blocking |
| **non-blocking** | 建議修，不擋流程 | 會讓程式碼更好，但不修也不會出錯 |
| **nit** | 小問題，可改可不改 | 命名、用詞、個人偏好 |

`production` 專案對安全和資料正確性的問題要嚴格；`side` 專案可以把「只影響少見情境」的問題放在 non-blocking。

### 6. 產出 review.md 內容

在唯讀沙盒裡（被 `codex exec` 呼叫時）：不要寫檔，**只把下面這一段當成最後的輸出**，不要加其他說明文字，由調度方寫進 `review.md`。可以寫檔時（使用者直接在 Codex 裡叫用）才直接寫進 `review.md`。

```markdown
# Review：<change 名稱>

## 第 1 輪（審查方：Codex，commit <sha>）

結論：❌ 有 blocking／✅ 沒有 blocking

### Blocking
- **B1** `src/orders/orders.service.ts:42`
  - 問題：…
  - 失敗情境：…
  - 建議修法：…

### Non-blocking
- **N1** `…`：…

### Nit
- **Z1** `…`：…
```

沒有的等級寫「無」。在唯讀模式下，第一行「# Review：…」不用輸出，從「## 第 1 輪」開始。

沒有 blocking 就結束，告訴使用者可以進入本機完整檢查和 archive。

---

## 實作方：回應

1. 讀 `review.md` 最新一輪。
2. **每一條 blocking** 都要處理，二選一：
   - **修正**：照意見修改，或用更好的方式解決同一個問題。
   - **反駁**：認為不成立時，寫出理由（例如審查方誤解 spec、該情境已在別處處理），並附上位置或證據。
3. blocking 指向 **spec 本身有問題**（需求寫錯或不清楚）時，先停下來問使用者；同意後先改 spec，再修實作。
4. non-blocking：在這次範圍內且改動很小就順手修，其他標為「後續處理」。nit 可忽略。
5. 修改後重跑 `npm run check && npm run check:db --if-present`。行為有改變時，重跑 `acceptance-evidence`。
6. 在 `review.md` 該輪底下寫入回應：

```markdown
### 實作方回應（Claude Code，commit <sha>）
- **B1**：✅ 已修正 — <怎麼修的>
- **B2**：💬 反駁 — <理由>
- **N1**：✅ 已修正／⏭️ 後續處理
```

7. 告訴使用者：可以請審查方進行第 2 輪。

---

## 審查方：第 2 輪

**範圍只有兩件事**，不重新審查整個 diff：

1. 上一輪的每條 blocking 是否解決：
   - 已修正 → 確認修法真的解決了那個失敗情境。
   - 被反駁 → 接受理由就撤銷；不接受就維持，寫明為什麼。
2. 這次修改有沒有帶來新問題：只看 `git diff <第 1 輪 commit>..HEAD`。新問題同樣分級。

寫入 `review.md`：

```markdown
## 第 2 輪（審查方：Codex，commit <sha>）

- **B1**：✅ 已解決
- **B2**：✅ 接受反駁／❌ 維持 — <理由>
- 新問題：無／**B3** …

結論：✅ 放行／⏸️ 交由使用者決定
```

輸出方式同第 1 輪：唯讀模式下只輸出這一段，由調度方寫入。

---

## 交由使用者決定

第 2 輪後還有 blocking 時，不要開第 3 輪。整理給使用者：每條未解決的 blocking、雙方的理由，以及三個選項：

| 選項 | 什麼時候用 |
|---|---|
| 照審查方的意見修 | 使用者同意這是問題 |
| 接受現狀放行 | 使用者判斷風險可以接受 |
| 修改 spec | 爭議的根源是 spec 沒寫清楚 |

使用者決定後，在 `review.md` 最後記下：

```markdown
## 最終決定（使用者）
- **B2**：接受現狀 — <使用者的理由>
```