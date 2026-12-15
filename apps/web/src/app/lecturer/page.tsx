import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/placeholder-page";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Trang giảng viên" };

export default async function LecturerPage() {
  const user = await requireUser("/lecturer");
  return <PlaceholderPage title="Trang giảng viên" email={user.email} />;
}
