import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { callApi } from "@/lib/api";

export const metadata: Metadata = { title: "Trạng thái hệ thống" };

export default function StatusPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-accent">Trạng thái hệ thống</h1>
      <div className="mt-6 rounded border border-slate-300 p-4">
        <Suspense fallback={<p className="text-slate-600">Đang kiểm tra…</p>}>
          <ApiStatus />
        </Suspense>
      </div>
    </main>
  );
}

async function ApiStatus() {
  // Check on every request, never at build time.
  await connection();
  const result = await callApi("/health");

  if (result.ok) {
    return (
      <>
        <p className="font-semibold">API đang hoạt động</p>
        <p className="mt-1 text-slate-600">Máy chủ và cơ sở dữ liệu phản hồi bình thường.</p>
      </>
    );
  }

  return (
    <>
      <p className="font-semibold text-red-700">
        {result.kind === "unreachable" ? "Không kết nối được API" : "API đang gặp sự cố"}
      </p>
      <p className="mt-1 text-slate-600">
        {result.kind === "unreachable"
          ? "Máy chủ không phản hồi. Vui lòng thử lại sau."
          : `Máy chủ có phản hồi nhưng báo lỗi (mã ${result.status}). Vui lòng thử lại sau.`}
      </p>
    </>
  );
}
