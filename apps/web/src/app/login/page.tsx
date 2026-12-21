import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getRedirect, LOGIN_PATH } from "@/lib/redirect-rules";
import { getCurrentUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

const NOTICES = new Map([
  ["expired", "Phiên đã hết hạn, hãy đăng nhập lại."],
  ["password-changed", "Đã đổi mật khẩu, hãy đăng nhập lại."],
]);

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // When the API is down the form stays usable and reports the problem on submit.
  const user = await getCurrentUser().catch(() => null);
  const target = getRedirect(LOGIN_PATH, user);
  if (target) redirect(target);

  const { notice } = await searchParams;

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-center text-2xl font-semibold text-accent">Quản lý sinh viên</h1>
      <LoginForm notice={NOTICES.get(String(notice))} />
    </main>
  );
}
