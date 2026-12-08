// 給 Server Component 使用的登入檢查。
// 頁面讀取資料前要呼叫 verifySession()；proxy.ts 只是樂觀檢查，這裡才是真正的防線。

import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { SESSION_COOKIE_NAME, isSessionValid } from "./session";

export async function verifySession(): Promise<boolean> {
  const cookieStore = await cookies();
  // 驗證到期時間要用現在時間，必須等到實際請求時才執行，不能在 prerender 時算。
  await connection();
  return isSessionValid(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}
