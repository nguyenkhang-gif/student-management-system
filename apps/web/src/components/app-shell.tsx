import Link from "next/link";
import type { ReactNode } from "react";
import { DismissibleDetails } from "@/components/dismissible-details";
import { logout } from "@/lib/logout";
import { CHANGE_PASSWORD_PATH, HOME_PATHS, type CurrentUser } from "@/lib/redirect-rules";

const ROLE_NAMES: Record<CurrentUser["role"], string> = {
  ADMIN: "Giáo vụ",
  LECTURER: "Giảng viên",
  STUDENT: "Sinh viên",
};

const menuItemClass = "block w-full px-4 py-2 text-left hover:bg-slate-100";

interface AppShellProps {
  user: CurrentUser;
  path: string;
  children: ReactNode;
}

export function AppShell({ user, path, children }: AppShellProps) {
  const home = HOME_PATHS[user.role];

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-300 px-4 py-3">
        <span className="font-semibold text-accent">Quản lý sinh viên</span>
        <nav aria-label="Menu chính">
          <Link
            href={home}
            aria-current={path === home ? "page" : undefined}
            className="py-1 hover:underline aria-[current=page]:border-b-2 aria-[current=page]:border-accent aria-[current=page]:font-semibold"
          >
            {user.role === "ADMIN" ? "Tài khoản" : "Trang chủ"}
          </Link>
        </nav>
        <DismissibleDetails className="relative ml-auto max-w-full">
          <summary className="cursor-pointer wrap-anywhere">
            {user.email} ({ROLE_NAMES[user.role]})
          </summary>
          <div className="absolute right-0 z-10 mt-2 w-48 rounded border border-slate-300 bg-white py-1 shadow">
            <Link
              href={CHANGE_PASSWORD_PATH}
              aria-current={path === CHANGE_PASSWORD_PATH ? "page" : undefined}
              className={menuItemClass}
            >
              Đổi mật khẩu
            </Link>
            <form action={logout}>
              <button className={menuItemClass}>Đăng xuất</button>
            </form>
          </div>
        </DismissibleDetails>
      </header>
      <main className="px-4 py-8">{children}</main>
    </>
  );
}
