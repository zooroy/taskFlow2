# auth Specification

## Purpose

讓唯一的擁有者用帳號和密碼登入 taskFlow，維持一段時間的登入狀態，並確保未登入的人無法使用任務頁面和任務 API。

## Requirements

### Requirement: 擁有者可以用帳號密碼登入
系統 SHALL 只接受一組由伺服器設定的帳號和密碼。帳號和密碼都正確時，系統 MUST 建立登入狀態。系統 MUST NOT 以明文保存密碼，只能保存密碼的雜湊值。

#### Scenario: 帳號密碼正確
- **WHEN** 使用者送出正確的帳號和密碼
- **THEN** 系統建立登入狀態，並回應登入成功

#### Scenario: 密碼錯誤
- **WHEN** 使用者送出正確的帳號和錯誤的密碼
- **THEN** 系統回應 `401`，訊息為「帳號或密碼錯誤」，且不建立登入狀態

#### Scenario: 帳號錯誤
- **WHEN** 使用者送出錯誤的帳號
- **THEN** 系統回應 `401`，訊息與密碼錯誤時相同，不透露是哪一項錯誤

#### Scenario: 缺少欄位
- **WHEN** 使用者送出的請求缺少帳號或密碼
- **THEN** 系統回應 `400`，且不建立登入狀態

### Requirement: 伺服器設定不完整時拒絕登入
帳號、密碼雜湊或 session 簽章金鑰任一項沒有設定，或簽章金鑰少於 32 bytes 時，系統 MUST 拒絕所有登入請求，並在伺服器記錄中寫出有問題的設定名稱，但不寫出任何設定值。

#### Scenario: 缺少設定
- **WHEN** 伺服器缺少任一項登入設定，且有人送出登入請求
- **THEN** 系統回應 `500`、不建立登入狀態，並在伺服器記錄中寫出缺少的設定名稱

#### Scenario: 簽章金鑰太短
- **WHEN** 伺服器的 session 簽章金鑰少於 32 bytes，且有人送出登入請求
- **THEN** 系統回應 `500`、不建立登入狀態，並在伺服器記錄中寫出簽章金鑰的設定名稱，且不把任何請求視為已登入

### Requirement: 登入狀態保存在受保護的 cookie
登入狀態 SHALL 保存在瀏覽器的 cookie，該 cookie MUST 無法被頁面上的 JavaScript 讀取，且在正式環境 MUST 只透過 HTTPS 傳送。登入狀態 MUST 經過伺服器簽章，被竄改時視為未登入。

#### Scenario: cookie 被竄改
- **WHEN** 請求帶著內容被修改過的登入 cookie
- **THEN** 系統把這個請求視為未登入

### Requirement: 登入狀態 7 天後失效
登入狀態 SHALL 在建立後 7 天失效，期間使用不會延長有效期。失效後擁有者必須重新登入。

#### Scenario: 7 天內
- **WHEN** 擁有者在登入後 7 天內發出請求
- **THEN** 系統視為已登入

#### Scenario: 超過 7 天
- **WHEN** 擁有者在登入超過 7 天後發出請求
- **THEN** 系統視為未登入

### Requirement: 擁有者可以登出
系統 SHALL 提供登出功能。登出後，該瀏覽器的登入狀態 MUST 立即清除。

#### Scenario: 登出
- **WHEN** 已登入的擁有者登出
- **THEN** 系統清除登入狀態，之後打開 `/tasks` 會被導到 `/login`

### Requirement: 未登入時無法使用任務頁面
未登入的請求打開 `/tasks` 時，系統 MUST 導到 `/login`，且不顯示任何任務內容。

#### Scenario: 未登入打開任務頁
- **WHEN** 未登入的使用者打開 `/tasks`
- **THEN** 系統導到 `/login`

#### Scenario: 已登入打開任務頁
- **WHEN** 已登入的擁有者打開 `/tasks`
- **THEN** 系統顯示任務頁

### Requirement: 未登入時無法使用任務 API
未登入的請求呼叫 `/api/tasks` 或其底下的路徑時，系統 MUST 回應 `401` 的 JSON，不導向其他頁面，也不回傳任何任務資料。

#### Scenario: 未登入呼叫任務 API
- **WHEN** 未登入的請求呼叫 `/api/tasks` 或 `/api/tasks/<id>`
- **THEN** 系統回應 `401` 的 JSON

### Requirement: 登入頁依登入狀態導向
已登入的擁有者打開 `/login` 時，系統 SHALL 導到 `/tasks`。在登入頁登入成功後，系統 SHALL 導到 `/tasks`。

#### Scenario: 已登入打開登入頁
- **WHEN** 已登入的擁有者打開 `/login`
- **THEN** 系統導到 `/tasks`

#### Scenario: 從登入頁登入成功
- **WHEN** 使用者在 `/login` 輸入正確的帳號和密碼並送出
- **THEN** 瀏覽器導到 `/tasks`

#### Scenario: 從登入頁登入失敗
- **WHEN** 使用者在 `/login` 輸入錯誤的帳號或密碼並送出
- **THEN** 頁面停留在 `/login`，並顯示「帳號或密碼錯誤」
