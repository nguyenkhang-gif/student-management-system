"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, useTransition } from "react";
import { Dialog } from "@/components/dialog";
import { USERS_KEY, type User } from "@/lib/users";
import { resetPassword, setUserDisabled, type ActionResult } from "./actions";
import { TemporaryPassword } from "./temporary-password";

export interface Confirmation {
  kind: "disable" | "enable" | "reset";
  user: User;
}

const TEXTS = {
  disable: {
    title: "Vô hiệu hóa tài khoản",
    description: "Người này bị đăng xuất ngay và không đăng nhập được cho đến khi được mở lại.",
    button: "Vô hiệu hóa",
  },
  enable: {
    title: "Mở lại tài khoản",
    description: "Người này đăng nhập lại được bằng mật khẩu hiện có.",
    button: "Mở lại",
  },
  reset: {
    title: "Đặt lại mật khẩu",
    description: "Mật khẩu cũ không dùng được nữa. Người này phải đăng nhập lại bằng mật khẩu tạm.",
    button: "Đặt lại mật khẩu",
  },
};

interface ConfirmDialogProps {
  confirmation: Confirmation;
  onClose: () => void;
}

export function ConfirmDialog({ confirmation: { kind, user }, onClose }: ConfirmDialogProps) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const text = TEXTS[kind];

  function confirm() {
    startTransition(async () => {
      const next =
        kind === "reset"
          ? await resetPassword(user.id)
          : await setUserDisabled(user.id, kind === "disable");
      if (next.ok || next.notFound) {
        void queryClient.invalidateQueries({ queryKey: [USERS_KEY] });
      }
      if (next.ok && !next.temporaryPassword) onClose();
      else setResult(next);
    });
  }

  if (result?.ok && result.temporaryPassword) {
    return (
      <Dialog key="password" title="Đã đặt lại mật khẩu">
        <TemporaryPassword
          email={user.email}
          password={result.temporaryPassword}
          onClose={onClose}
        />
      </Dialog>
    );
  }

  const isGone = result?.ok === false && result.notFound;

  return (
    <Dialog key="confirm" title={text.title} onEscape={isPending ? undefined : onClose}>
      <p className="mt-4 font-medium wrap-anywhere">{user.email}</p>
      <p className="mt-2">{text.description}</p>
      {result?.ok === false && (
        <p role="alert" className="mt-4 text-red-700">
          {result.error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="rounded border border-slate-400 px-4 py-2 font-medium disabled:opacity-60"
        >
          {isGone ? "Đóng" : "Hủy"}
        </button>
        {!isGone && (
          <button
            type="button"
            onClick={confirm}
            disabled={isPending}
            className={`rounded px-4 py-2 font-semibold text-white disabled:opacity-60 ${kind === "disable" ? "bg-red-700" : "bg-accent"}`}
          >
            {isPending ? "Đang xử lý…" : text.button}
          </button>
        )}
      </div>
    </Dialog>
  );
}
