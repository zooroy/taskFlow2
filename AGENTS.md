<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- qa-setup:start -->
## 品質流程（由 project-qa-setup 產生）

- 品質等級看 `package.json` 的 `qa.tier`：`side` 或 `production`。
- 每個 task 完成後：只對改動的檔案跑 tsc、eslint 和相關的單元測試。
- 新專案的第一個 change 只建骨架、不寫功能。這個 change 跳過 acceptance-evidence 和 cross-review，只要本機完整檢查和 `@smoke` 測試通過。
- 實作完成後、互審之前：用 acceptance-evidence 產生驗收報告。
- archive 之前做「本機完整檢查」，必須全部通過：
  1. `npm run check`
  2. 有 `openspec/` 時，再跑 `npx openspec validate --all --strict`
  3. 有安裝 Semgrep 時，再跑 `semgrep scan --config p/default --error --metrics off`（與 CI 同一組規則）；沒安裝就略過，交給 CI
- `production`：強制 TDD，先寫失敗的測試再實作。`side`：不強制。
- 互審：Claude Code ↔ Codex 互相 review diff，最多 2 輪；沒有 blocking 問題就放行。`side` 專案改動小於 50 行，或只改文件、設定時，可以跳過。
- 有 `openspec/` 時：照 OpenSpec 流程走，archive 放在互審和本機完整檢查之後、push 之前。CI 紅燈時，只改程式碼就好；spec 需要大改時才 `git revert` archive 那個 commit。
- 前端元件測試用 Testing Library，外部 API 不要在測試裡打真的 API，一律用 mock 模擬。
- Secrets 一律放環境變數，不要寫在程式碼裡。
- `.claude/hooks/guard.mjs` 擋下的操作，照提示改用正確做法，不要嘗試用其他寫法繞過；真的需要時問使用者。
- E2E：重要流程的測試加上 `@smoke`；`side` 專案的 CI 只跑這些。
<!-- qa-setup:end -->
