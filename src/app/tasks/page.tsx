// 任務列表頁（需登入）。任務的新增、修改、刪除在任務 CRUD 的 change 實作。
// Cache Components 啟用時，讀取 session（cookies）必須放在 <Suspense> 裡。

import { Suspense } from "react";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/auth";
import { LogoutButton } from "./logout-button";

export default function TasksPage() {
  return (
    <main>
      <Suspense fallback={<p>載入中…</p>}>
        <TasksContent />
      </Suspense>
    </main>
  );
}

async function TasksContent() {
  if (!(await verifySession())) redirect("/login");
  return (
    <>
      <h1>任務</h1>
      <LogoutButton />
    </>
  );
}
