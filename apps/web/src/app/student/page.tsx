import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/placeholder-page";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Trang sinh viên" };

export default async function StudentPage() {
  const user = await requireUser("/student");
  return <PlaceholderPage title="Trang sinh viên" email={user.email} />;
}
