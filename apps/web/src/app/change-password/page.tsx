import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { logout } from "@/lib/logout";
import { CHANGE_PASSWORD_PATH } from "@/lib/redirect-rules";
import { requireUser } from "@/lib/session";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = { title: "Đổi mật khẩu" };

export default async function ChangePasswordPage() {
  const user = await requireUser(CHANGE_PASSWORD_PATH);

  if (!user.mustChangePassword) {
    return (
      <AppShell user={user} path={CHANGE_PASSWORD_PATH}>
        <div className="mx-auto max-w-sm">
          <h1 className="text-2xl font-semibold">Đổi mật khẩu</h1>
          <ChangePasswordForm />
        </div>
      </AppShell>
    );
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold">Đổi mật khẩu</h1>
      <p className="mt-4">Bạn cần đổi mật khẩu tạm trước khi tiếp tục.</p>
      <ChangePasswordForm />
      <form action={logout} className="mt-4">
        <button className="w-full rounded border border-slate-400 px-4 py-2 font-medium">
          Đăng xuất
        </button>
      </form>
    </main>
  );
}
