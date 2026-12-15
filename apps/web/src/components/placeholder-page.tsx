import { logout } from "@/lib/logout";

export function PlaceholderPage({ title, email }: { title: string; email: string }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-accent">{title}</h1>
      <p className="mt-4">{email}</p>
      <form action={logout} className="mt-4">
        <button className="rounded border border-slate-400 px-4 py-2 font-medium">Đăng xuất</button>
      </form>
    </main>
  );
}
