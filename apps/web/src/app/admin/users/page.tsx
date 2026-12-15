import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AdminUsersPage() {
  const user = await requireUser("/admin/users");

  return (
    <AppShell user={user} path="/admin/users">
      <h1 className="text-2xl font-semibold">Tài khoản</h1>
    </AppShell>
  );
}
