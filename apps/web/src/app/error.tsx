"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-accent">Không tải được trang</h1>
      <p role="alert" className="mt-4">
        Không kết nối được hệ thống. Thử lại sau.
      </p>
      <button
        onClick={retry}
        className="mt-4 rounded border border-slate-400 px-4 py-2 font-medium"
      >
        Thử lại
      </button>
    </main>
  );
}
