// 單一任務 API（需登入）
// - GET    /api/tasks/{id}: 取得任務
// - PUT    /api/tasks/{id}: 修改任務
// - DELETE /api/tasks/{id}: 刪除任務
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
export const PUT = handle;
export const DELETE = handle;
