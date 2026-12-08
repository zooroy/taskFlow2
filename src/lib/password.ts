// 密碼雜湊：使用 Node 內建的 scrypt。
// 只依賴 node:crypto，讓雜湊 script 和 Playwright 設定也能直接使用。
//
// 格式：scrypt:<N>:<r>:<p>:<salt base64>:<hash base64>
// 參數跟雜湊存在一起，之後調整參數也不會讓舊的雜湊失效。
// 分隔符號用 `:` 而不是常見的 `$`：Next 讀取 .env 檔時會把 `$` 當成變數展開，雜湊會被破壞。

import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";

const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const SEPARATOR = ":";

// scrypt 需要約 128 * N * r bytes 的記憶體；留一倍空間，避免超過預設上限。
function maxmemFor(n: number, r: number): number {
  return 256 * n * r;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LENGTH);
  const hash = scryptSync(password, salt, KEY_LENGTH, {
    N,
    r: R,
    p: P,
    maxmem: maxmemFor(N, R),
  });
  return ["scrypt", N, R, P, salt.toString("base64"), hash.toString("base64")].join(SEPARATOR);
}

type ParsedHash = { n: number; r: number; p: number; salt: Buffer; hash: Buffer };

function parseHash(stored: string): ParsedHash | null {
  const parts = stored.split(SEPARATOR);
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;
  const [n, r, p] = parts.slice(1, 4).map(Number);
  if (![n, r, p].every((v) => Number.isInteger(v) && v > 0)) return null;
  // N 必須是 2 的次方
  if ((n & (n - 1)) !== 0) return null;
  const salt = Buffer.from(parts[4], "base64");
  const hash = Buffer.from(parts[5], "base64");
  if (salt.length === 0 || hash.length === 0) return null;
  return { n, r, p, salt, hash };
}

function scryptAsync(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: { N: number; r: number; p: number; maxmem: number },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

// 雜湊格式錯誤時回傳 false，不丟出錯誤。
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parseHash(stored);
  if (!parsed) return false;
  let actual: Buffer;
  try {
    actual = await scryptAsync(password, parsed.salt, parsed.hash.length, {
      N: parsed.n,
      r: parsed.r,
      p: parsed.p,
      maxmem: maxmemFor(parsed.n, parsed.r),
    });
  } catch {
    return false;
  }
  return timingSafeEqual(actual, parsed.hash);
}
