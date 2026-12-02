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
