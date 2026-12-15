import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/placeholder-page";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AdminUsersPage() {
  const user = await requireUser("/admin/users");
  return <PlaceholderPage title="Tài khoản" email={user.email} />;
}
