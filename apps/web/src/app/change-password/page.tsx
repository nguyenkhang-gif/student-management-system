import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/placeholder-page";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Đổi mật khẩu" };

export default async function ChangePasswordPage() {
  const user = await requireUser("/change-password");
  return <PlaceholderPage title="Đổi mật khẩu" email={user.email} />;
}
