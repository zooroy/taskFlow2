---
name: "project-qa-setup"
description: "替 Node.js 專案接上 zooroy/ci-workflows 的品質流程（tier、測試工具、scripts、CI、Dependabot、hooks、AGENTS.md），或在上線前把 side 專案升級為 production。"
---

# project-qa-setup

把專案接上共用的輕量品質流程。共用 CI 的邏輯放在 `zooroy/ci-workflows`，這個 skill 只做「專案端」的一次性設定。

兩種模式：

- **init**：開新專案，或把舊專案接上這套流程。預設 tier 為 `side`。
- **promote**：準備上線前，把 `side` 升級為 `production`，補齊測試工具，並檢查還缺什麼。

使用者沒說是哪一種時：`package.json` 沒有 `qa.tier` 就是 init；已經是 `side` 而且使用者提到上線、正式版，就是 promote。不確定就問一句。

## 原則

1. **可以重複執行**：已存在的檔案先比對，只補缺的部分。要覆蓋或修改使用者既有的內容前，先列出差異並取得同意。
2. **範本只有一份**：`ci.yml` 和 `dependabot.yml` 一律從 `zooroy/ci-workflows` 的 `v1` 抓，不要自己重寫。
3. **只裝用得到的東西**：依偵測結果決定要加哪些 script；缺的測試工具只「提議」安裝，由使用者挑選，不自己決定。
4. **不綁定 OpenSpec**：不產生、不修改 OpenSpec 的設定檔，也不把 `openspec validate` 放進 `check` script。有 `openspec/` 資料夾時，本機和 CI 才另外跑 `openspec validate`。
5. **改 GitHub 設定前先問**：branch protection、repo 設定都要使用者確認後才執行。

抓範本的方式（擇一）：

```bash
gh api "repos/zooroy/ci-workflows/contents/templates/ci.yml?ref=v1" -H "Accept: application/vnd.github.raw"
curl -fsSL "https://raw-githubusercontent-com.ali360.cloudns.ch/zooroy/ci-workflows/v1/templates/ci.yml"
```

---

## init 模式

### 1. 前置檢查

- 必須是 git repo，且根目錄有 `package.json`。沒有的話先停下來，並告訴使用者新專案的做法：
  - 用**第一個 change 只建骨架、不寫功能**（例如 propose「建立專案骨架」），功能從第二個 change 開始。
  - 在這個 change 的 `tasks.md` 最後一項寫「執行 project-qa-setup（init）」，apply 建好骨架後就會接著跑。
  - 建議把 explore 討論好的產品方向寫進這個 change 的 `proposal.md`。
  - 沒有用 OpenSpec 的話，就先用框架建好專案（例如 `create-next-app`、`nest new`）再回來跑。
- 只支援 **npm**。看到 `pnpm-lock.yaml` 或 `yarn.lock` 就告知目前 `ci-workflows` 只支援 npm，詢問要不要繼續做 CI 以外的部分。
- 有 `workspaces`（monorepo）時先告知：目前的 CI 只看根目錄的 `package.json`，請使用者決定要不要繼續。

### 2. 偵測技術棧

讀 `package.json` 的 dependencies 和 devDependencies，以及專案檔案：

| 偵測項目 | 依據 |
|---|---|
| 專案類型 | `next` 或 `react` → 前端；`@nestjs/core` → 後端 API；兩者都有就是全端 |
| TypeScript | `typescript`、`tsconfig.json` |
| ESLint | `eslint`、eslint 設定檔 |
| Prettier | `prettier`、prettier 設定檔 |
| 單元測試 | `vitest` 或 `jest` |
| 元件測試 | `@testing-library/react` |
| API mock | `msw` |
| 後端 API 測試 | `supertest` |
| 資料庫 | `typeorm`，以及 `pg` |
| TypeORM data source | 搜尋 `data-source.ts`、`ormconfig.*`、`new DataSource(` |
| E2E | `@playwright/test`、`playwright.config.*` |
| OpenSpec | `openspec/` 資料夾 |

把偵測結果列成一張表給使用者看，再往下做。

### 3. 問 tier

問一次：`side`（快速版，預設）還是 `production`？寫進 `package.json`：

```json
"qa": { "tier": "side" }
```

### 4. 補上缺少的測試工具（提議，由使用者挑選）

依專案類型和 tier，對照下表找出「建議有但還沒裝」的工具。已經裝了的不要重裝，也不要換掉（例如專案已經用 jest，就繼續用 jest，不要建議改成 vitest）。

| 工具 | 用途 | side | production |
|---|---|---|---|
| 單元測試（vitest；已有 jest 就用 jest） | `check` 裡的單元測試 | 建議 | 必備 |
| Testing Library + jsdom | React 元件測試（前端才需要） | 可選 | 建議 |
| MSW | 模擬 API 回應（前端才需要） | 可選 | 建議 |
| supertest | 後端 API 測試（NestJS 才需要） | 可選 | 建議 |
| Playwright | e2e 與驗收證據（有畫面的專案才需要） | 可選（只跑 `@smoke`） | 必備 |

用一張表列出「缺什麼、為什麼需要、會執行的安裝指令」，讓使用者勾選要裝哪些。使用者都不裝也可以：對應的 script 就不加，收尾時記在「待辦」裡。production 的「必備」項目不裝時，要提醒：`acceptance-evidence` 的驗收和 promote 檢查會因此不通過。

安裝後只建立**最小**設定；專案已經有設定檔就不覆蓋，改成列出建議的修改。

**Vitest（前端）**

```bash
npm i -D vitest @vitejs/plugin-react jsdom
```

`vitest.config.ts`：

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['**/node_modules/**', 'e2e/**'],
  },
});
```

專案有用 `tsconfig` 的 path alias（例如 `@/`）時，再加裝 `vite-tsconfig-paths` 並放進 plugins。

**Vitest（NestJS）**

NestJS 的 decorator 需要 SWC 轉譯：

```bash
npm i -D vitest unplugin-swc @swc/core
```

```ts
import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

export default defineConfig({
  plugins: [swc.vite()],
  test: { globals: true, root: './' },
});
```

**Testing Library**

```bash
npm i -D @testing-library/react @testing-library/dom @testing-library/user-event @testing-library/jest-dom
```

`vitest.setup.ts` 加上：

```ts
import '@testing-library/jest-dom/vitest';
```

**MSW**

```bash
npm i -D msw
```

建立 `src/mocks/handlers.ts`（先放空陣列 `export const handlers = [];`）和 `src/mocks/server.ts`：

```ts
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
```

`vitest.setup.ts` 加上：

```ts
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './src/mocks/server';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

**supertest（NestJS）**

```bash
npm i -D supertest @types/supertest
```

NestJS 專案通常已經有 `test/app.e2e-spec.ts` 範例，不用另外建立。

**Playwright**

```bash
npm i -D @playwright/test
npx playwright install chromium
```

不要用會產生 GitHub Actions workflow 的初始化方式；CI 已經由 `ci-workflows` 負責。建立 `playwright.config.ts`：

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
```

`webServer.command` 和 port 依專案的啟動方式調整。問使用者要不要建立一個最小的 smoke 測試 `e2e/smoke.spec.ts`：

```ts
import { test, expect } from '@playwright/test';

test('首頁可以開啟', { tag: ['@smoke'] }, async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.ok()).toBeTruthy();
});
```

### 5. 補上 scripts

已經有同名 script 就保留，只在內容明顯不足時提出建議。

- **`check`（必備）**：只放「型別、程式碼品質、單元測試」，依目前裝有的工具組合（包含上一步剛裝的），例如 `tsc --noEmit && eslint . && vitest run`（用 jest 就換成 `jest`）。三樣都沒有時，至少放 `tsc --noEmit` 或請使用者決定。不要放進 `openspec validate`、e2e 或資料庫檢查。
- **`check:db`（有 TypeORM 才加）**：
  ```json
  "check:db": "typeorm-ts-node-commonjs migration:run -d <data-source> && typeorm-ts-node-commonjs migration:generate src/migrations/Check --check -d <data-source>"
  ```
  - `<data-source>` 換成實際路徑，migrations 資料夾依專案現況調整。
  - 確認 data source 讀的是環境變數（CI 會提供 `DATABASE_URL`，以及 `DB_HOST`、`DB_PORT`、`DB_USERNAME`、`DB_PASSWORD`、`DB_DATABASE`）。如果是寫死的，提醒使用者改。
  - 確認沒有 `synchronize: true`。有的話提醒：一律用 migration 改 schema。
  - 有需要資料庫的整合測試（例如 supertest）時，詢問要不要一起接在後面。
- **`test:e2e`（有 Playwright 才加）**：必須直接是 `playwright test`，因為 CI 在 side 模式會在後面接 `--grep @smoke`。提醒使用者：重要流程的測試要加上 `@smoke`。

### 6. 放 CI 與 Dependabot 設定

- 從 `ci-workflows@v1` 抓 `templates/ci.yml`，寫到 `.github/workflows/ci.yml`。
- 依 tier 抓 `templates/dependabot.side.yml` 或 `templates/dependabot.production.yml`，寫到 `.github/dependabot.yml`。
- 檔案已存在時比對差異，請使用者決定要不要覆蓋。

### 7. Git hooks（pre-commit）

```bash
npm i -D husky lint-staged
npx husky init
```

`.husky/pre-commit` 改成：

```sh
npx lint-staged
if command -v gitleaks >/dev/null 2>&1; then
  gitleaks git --staged --no-banner
else
  echo "⚠️ 未安裝 gitleaks，略過 secret 掃描（brew install gitleaks）"
fi
```

`package.json` 加上 lint-staged 設定，只放有安裝的工具：

```json
"lint-staged": {
  "*.{ts,tsx,js,jsx}": ["eslint --fix", "prettier --write"]
}
```

不要加 pre-push：push 前的完整檢查由流程裡的「本機完整檢查」負責。

### 7-1. Claude Code hook（擋掉繞過流程或危險的操作）

Claude Code 每次執行指令或改檔案前，先由這支腳本檢查。「一定不對」的直接擋，有灰色地帶的先問使用者。兩個檔案都進版控。

| 情況 | 處理 |
|---|---|
| `git commit --no-verify`（或 `-n`） | 擋 |
| `git push --force` / `-f`（`--force-with-lease` 可以） | 擋 |
| 直接 push 到 `main` / `master` | 擋 |
| 修改 `.env`、`.env.*`（`.env.example` 除外） | 擋 |
| 寫入 `synchronize: true` | 擋 |
| `git reset --hard` | 先問 |
| `rm -rf`（只刪 `node_modules`、`dist`、`.next`、測試報告這類產物時不問） | 先問 |

**`.claude/settings.json`**：檔案不存在就建立；已存在就把下面這個 `PreToolUse` 項目合併進去，保留原本的設定，修改前先列出差異。不要動 `.claude/settings.local.json`。

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|Edit|Write|MultiEdit",
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard.mjs\"" }
        ]
      }
    ]
  }
}
```

**`.claude/hooks/guard.mjs`**：已存在就比對差異，不覆蓋。

```js
// project-qa-setup：Claude Code PreToolUse 防護
// 擋掉繞過流程或危險的操作；有灰色地帶的改成先問使用者。
import { readFileSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8'));
const tool = input.tool_name;
const t = input.tool_input ?? {};

const deny = (msg) => {
  console.error(`⛔ ${msg}`);
  process.exit(2);
};
const ask = (msg) => {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: msg,
    },
  }));
  process.exit(0);
};

if (tool === 'Bash') {
  const cmd = t.command ?? '';

  if (/\bgit\s+commit\b[^\n]*(--no-verify|\s-n(\s|$))/.test(cmd)) {
    deny('不要用 --no-verify 繞過 pre-commit。請修好 lint 或 gitleaks 指出的問題再 commit。');
  }
  if (/\bgit\s+push\b[^\n]*(--force(?!-with-lease)|\s-f(\s|$))/.test(cmd)) {
    deny('不要用 --force。真的需要時改用 --force-with-lease，而且只能用在自己的分支。');
  }
  if (/\bgit\s+push\b[^\n]*[\s:](main|master)(\s|$)/.test(cmd)) {
    deny('不要直接 push 到 main，請 push 到分支並開 PR，讓 CI 把關。');
  }
  if (/\bgit\s+reset\s+--hard\b/.test(cmd)) {
    ask(`這個指令會丟掉未 commit 的改動，無法復原：${cmd}`);
  }
  const rm = cmd.match(/\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|-r\s+-f|-f\s+-r)\s+([^;&|\n]+)/);
  if (rm) {
    const targets = rm[2].trim().split(/\s+/);
    const safe = /^(\.\/)?(node_modules|dist|build|\.next|out|coverage|playwright-report|test-results|acceptance-results|e2e-results\.json)\/?$/;
    if (!targets.every((p) => safe.test(p))) {
      ask(`這個指令會刪除檔案，無法復原：${cmd}`);
    }
  }
}

if (['Edit', 'Write', 'MultiEdit'].includes(tool)) {
  const file = t.file_path ?? '';
  if (/(^|\/)\.env($|\.)/.test(file) && !/\.env\.example$/.test(file)) {
    deny('不要修改 .env 檔。需要新的環境變數時，請更新 .env.example 並告訴使用者。');
  }
  const newText = [t.content, t.new_string, ...(t.edits ?? []).map((e) => e.new_string)]
    .filter(Boolean)
    .join('\n');
  if (/synchronize\s*:\s*true/.test(newText)) {
    deny('不要用 synchronize: true，schema 變更一律產生 migration。');
  }
}

process.exit(0);
```

專案沒有用 TypeORM 時，保留 `synchronize` 那段也無妨（不會觸發）。

建立後驗證：

```bash
echo '{"tool_name":"Bash","tool_input":{"command":"git commit --no-verify -m test"}}' | node .claude/hooks/guard.mjs; echo "exit=$?"
```

應該印出 ⛔ 訊息並且 `exit=2`。並提醒使用者：Claude Code 要重新啟動，新的 hook 才會生效。

這是安全網，不是沙盒：只認得常見寫法（例如用 `echo ... > .env` 寫檔就擋不到），最後防線仍是 branch protection 和 CI。它也只管 Claude Code，Codex 不會讀這個設定。

### 8. `.gitignore`

有 Playwright 時，確認 `.gitignore` 包含 `playwright-report/`、`test-results/`、`e2e-results.json`、`acceptance-results/`。

### 9. AGENTS.md 與 CLAUDE.md

在 `AGENTS.md` 寫入下面這段，用標記包起來。之後重跑時只更新標記之間的內容，標記以外是使用者自己的內容，一律保留。依偵測結果刪掉不適用的行（例如沒有資料庫就拿掉 migration 那行）。

```markdown
<!-- qa-setup:start -->
## 品質流程（由 project-qa-setup 產生）

- 品質等級看 `package.json` 的 `qa.tier`：`side` 或 `production`。
- 每個 task 完成後：只對改動的檔案跑 tsc、eslint 和相關的單元測試。
- 新專案的第一個 change 只建骨架、不寫功能。這個 change 跳過 acceptance-evidence 和 cross-review，只要本機完整檢查和 `@smoke` 測試通過。
- 實作完成後、互審之前：用 acceptance-evidence 產生驗收報告。
- archive 之前做「本機完整檢查」，必須全部通過：
  1. `npm run check && npm run check:db --if-present`
  2. 有 `openspec/` 時，再跑 `npx openspec validate --all --strict`
  3. 有安裝 Semgrep 時，再跑 `semgrep scan --config p/default --error --metrics off`（與 CI 同一組規則）；沒安裝就略過，交給 CI
- `production`：強制 TDD，先寫失敗的測試再實作。`side`：不強制。
- 互審：Claude Code ↔ Codex 互相 review diff，最多 2 輪；沒有 blocking 問題就放行。`side` 專案改動小於 50 行，或只改文件、設定時，可以跳過。
- 有 `openspec/` 時：照 OpenSpec 流程走，archive 放在互審和本機完整檢查之後、push 之前。CI 紅燈時，只改程式碼就好；spec 需要大改時才 `git revert` archive 那個 commit。
- 資料庫：schema 變更一律產生 migration，不要用 `synchronize: true`。
- 前端元件測試用 Testing Library，外部 API 一律用 MSW 模擬，不要在測試裡打真的 API。
- Secrets 一律放環境變數，不要寫在程式碼裡。
- `.claude/hooks/guard.mjs` 擋下的操作，照提示改用正確做法，不要嘗試用其他寫法繞過；真的需要時問使用者。
- E2E：重要流程的測試加上 `@smoke`；`side` 專案的 CI 只跑這些。
<!-- qa-setup:end -->
```

確認 `CLAUDE.md` 有一行 `@AGENTS.md`。沒有就加在最上面；`CLAUDE.md` 不存在就建立，內容只放這一行。

### 10. 本機驗證

```bash
npm install
npm run check && npm run check:db --if-present
```

有 `openspec/` 時再跑 `npx openspec validate --all --strict`。有安裝 Semgrep 時再跑 `semgrep scan --config p/default --error --metrics off`。有安裝 Playwright 且建了 smoke 測試時，再跑一次 `npm run test:e2e -- --grep @smoke`。

失敗時先回報原因，不要為了讓它通過而改掉使用者的程式碼或刪掉檢查項目，問使用者要怎麼處理。

### 11. GitHub 端設定（需要使用者確認）

1. 用 `gh repo view --json visibility,nameWithOwner` 確認 repo 狀態。
2. 提醒使用者：要等第一個 PR 在 GitHub 上跑過 CI 之後，才能設定 required checks。新專案通常就是骨架 change 的那個 PR。
3. private repo 而且是 Free 方案時，說明 branch protection 不能用，auto-merge 也就沒辦法依 CI 結果把關。改成 public，或升級 GitHub Pro。
4. 使用者同意後，執行 `ci-workflows@v1` 的 `scripts/protect-main.sh`：
   ```bash
   gh api "repos/zooroy/ci-workflows/contents/scripts/protect-main.sh?ref=v1" -H "Accept: application/vnd.github.raw" | bash -s -- OWNER/REPO
   ```
5. 提醒到 repo 的 Settings → Code security 開啟 Dependabot security updates。

### 12. 收尾

列一張表：新增或修改了哪些檔案、裝了哪些工具、加了哪些 scripts、CI 會跑哪些 job、Claude Code hook 擋哪些操作。另列「待辦」：使用者選擇不裝的測試工具，以及要使用者自己做的步驟（例如 branch protection、安裝 gitleaks）。本機沒有 `semgrep` 時，提醒可以用 `brew install semgrep` 安裝，這樣安全問題在 push 前就看得到；不裝也沒關係，CI 一樣會跑。

---

## promote 模式

建議在上線前 1 到 2 週執行，讓紅燈在還沒有真實使用者時出現、處理。

### 1. 確認

先說明升級後會變嚴格的地方：完整 e2e、TDD、每週 Dependabot、部署前的人工確認，問使用者要不要繼續。

### 2. 更新設定

- `package.json` 的 `qa.tier` 改為 `production`。
- 從 `ci-workflows@v1` 抓 `templates/dependabot.production.yml`，取代 `.github/dependabot.yml`。

### 3. 補齊測試工具

用 init 模式第 4 步的表，改看 `production` 那一欄，提議安裝還缺的工具，做法相同：列出、讓使用者挑選、只建最小設定。裝完後更新 `check`、`test:e2e` 這些 script。

### 4. 上線準備檢查

逐項檢查，結果用 ✅ 或 ⚠️ 列成清單，**不要自動修**大的問題。

| 項目 | 怎麼檢查 |
|---|---|
| 測試工具 | production 的必備工具都已安裝 |
| E2E 涵蓋 | 計算 Playwright 測試總數和 `@smoke` 數量。有 OpenSpec 時，列出 `openspec/specs/` 裡還沒有對應 e2e 的 scenario |
| 完整 e2e 能過 | 本機執行 `npm run test:e2e`（不加 `--grep`） |
| Migration | data source 沒有 `synchronize: true`，`npm run check:db` 能過 |
| Secrets | 用 `gitleaks git` 掃整個 git 歷史（不只 staged） |
| 監控 | 有沒有 `@sentry/*` 之類的錯誤追蹤；沒有的話建議加上，並設定 uptime 監控 |
| 部署確認 | 提醒在部署平台或 GitHub Environments 設定 production 部署前的人工確認 |
| Rollback | 確認部署平台能一鍵回滾；有破壞性 schema 變更的話，提醒拆成兩次 release |

### 5. 收尾

列出已更新的設定、裝了哪些工具和檢查結果，⚠️ 的項目附上建議做法。最後提醒：CI 全綠、流程順利跑過幾輪之後再正式上線。