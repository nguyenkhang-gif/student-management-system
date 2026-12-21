"use client";

import { useState } from "react";

interface TemporaryPasswordProps {
  email: string;
  password: string;
  onClose: () => void;
}

export function TemporaryPassword({ email, password, onClose }: TemporaryPasswordProps) {
  const [copyMessage, setCopyMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopyMessage("Đã sao chép.");
    } catch {
      setCopyMessage("Không sao chép được. Hãy chọn mật khẩu và sao chép bằng tay.");
    }
  }

  return (
    <>
      <p className="mt-4 wrap-anywhere">Mật khẩu tạm của {email}:</p>
      <p className="mt-2 rounded bg-slate-100 px-3 py-2 font-mono text-lg select-all">{password}</p>
      <p className="mt-2 font-medium">Mật khẩu này chỉ hiện một lần.</p>
      <p role="status" className="mt-2 min-h-6">
        {copyMessage}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          autoFocus
          onClick={copy}
          className="rounded border border-slate-400 px-4 py-2 font-medium"
        >
          Sao chép
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded bg-accent px-4 py-2 font-semibold text-white"
        >
          Đóng
        </button>
      </div>
    </>
  );
}
