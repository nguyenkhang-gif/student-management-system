import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Trang chủ" };

export default async function LecturerPage() {
  const user = await requireUser("/lecturer");

  return (
    <AppShell user={user} path="/lecturer">
      <h1 className="text-2xl font-semibold wrap-anywhere">Xin chào, {user.email}</h1>
      <p className="mt-4">Lịch dạy sẽ có ở đây.</p>
    </AppShell>
  );
}
