// 產生登入密碼的雜湊值：npm run hash-password
// 互動模式下輸入兩次密碼（不會顯示在畫面上）；也可以從 stdin 傳入，例如：
//   printf '%s' "$PASSWORD" | npm run --silent hash-password
// 輸出一行 AUTH_PASSWORD_HASH=...，貼進 .env.local。

import { hashPassword } from "../src/lib/password.ts";

const MIN_RECOMMENDED_LENGTH = 16;

function readHidden(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stderr.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stderr.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0003") {
          // Ctrl+C
          stdin.setRawMode(false);
          process.stderr.write("\n");
          process.exit(130);
        }
        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
        } else {
          value += char;
        }
      }
    };
    stdin.on("data", onData);
  });
}

async function readPiped(): Promise<string> {
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  return data.replace(/\r?\n$/, "");
}

async function main() {
  let password: string;
  if (process.stdin.isTTY) {
    password = await readHidden("密碼：");
    const confirm = await readHidden("再輸入一次：");
    if (password !== confirm) {
      console.error("兩次輸入的密碼不一樣。");
      process.exit(1);
    }
  } else {
    password = await readPiped();
  }

  if (password.length === 0) {
    console.error("密碼不能是空的。");
    process.exit(1);
  }
  if (password.length < MIN_RECOMMENDED_LENGTH) {
    console.error(
      `提醒：登入沒有次數限制，建議使用 ${MIN_RECOMMENDED_LENGTH} 字以上的隨機密碼。`,
    );
  }

  console.log(`AUTH_PASSWORD_HASH=${hashPassword(password)}`);
}

main();
