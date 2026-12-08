// 樂觀檢查：只看 session cookie 決定導向。
// 這不是唯一的防線，/tasks 頁面和 /api/tasks 的 handler 也會再檢查一次。

import { NextResponse, type NextRequest } from "next/server";
import { isRequestAuthenticated, unauthorizedResponse } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const loggedIn = await isRequestAuthenticated(request);

  if (pathname === "/login") {
    return loggedIn ? NextResponse.redirect(new URL("/tasks", request.url)) : NextResponse.next();
  }

  if (loggedIn) return NextResponse.next();

  if (pathname.startsWith("/api/")) return unauthorizedResponse();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/tasks/:path*", "/api/tasks/:path*", "/login"],
};
