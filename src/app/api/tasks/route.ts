// 任務集合 API（需登入）
// - GET  /api/tasks: 列出任務
// - POST /api/tasks: 新增任務
// 目前只有登入檢查，實際功能在任務 CRUD 的 change 實作。

import type { NextRequest } from "next/server";
import { isRequestAuthenticated, unauthorizedResponse } from "@/lib/session";

async function handle(request: NextRequest) {
  if (!(await isRequestAuthenticated(request))) {
    return unauthorizedResponse();
  }
  return Response.json({ error: "not implemented" }, { status: 501 });
}

export const GET = handle;
export const POST = handle;
