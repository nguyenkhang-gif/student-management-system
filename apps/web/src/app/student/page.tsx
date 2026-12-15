import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Trang chủ" };

export default async function StudentPage() {
  const user = await requireUser("/student");

  return (
    <AppShell user={user} path="/student">
      <h1 className="text-2xl font-semibold wrap-anywhere">Xin chào, {user.email}</h1>
      <p className="mt-4">Lịch học sẽ có ở đây.</p>
    </AppShell>
  );
}
