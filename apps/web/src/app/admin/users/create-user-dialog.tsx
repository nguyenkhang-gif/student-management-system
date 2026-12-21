"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, useTransition, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { ROLE_NAMES, USERS_KEY } from "@/lib/users";
import { createUser } from "./actions";
import { TemporaryPassword } from "./temporary-password";

const inputClass = "mt-1 block w-full rounded border border-slate-400 bg-white px-3 py-2";

export function CreateUserDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);

  // onSubmit instead of a form action: React empties the fields after a form action.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await createUser(form);
      if (!result.ok) return setError(result.error);
      setCreated({ email: String(form.get("email")), password: result.temporaryPassword ?? "" });
      void queryClient.invalidateQueries({ queryKey: [USERS_KEY] });
    });
  }

  if (created) {
    return (
      <Dialog key="created" title="Đã tạo tài khoản">
        <TemporaryPassword {...created} onClose={onClose} />
      </Dialog>
    );
  }

  return (
    <Dialog key="form" title="Tạo tài khoản" onEscape={isPending ? undefined : onClose}>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <label className="block font-medium">
          Vai trò
          <select name="role" className={inputClass}>
            <option value="STUDENT">{ROLE_NAMES.STUDENT}</option>
            <option value="LECTURER">{ROLE_NAMES.LECTURER}</option>
          </select>
        </label>
        <label className="block font-medium">
          Họ tên
          <input name="name" required autoComplete="off" className={inputClass} />
        </label>
        <label className="block font-medium">
          Mã
          <input name="code" required autoComplete="off" className={inputClass} />
        </label>
        <label className="block font-medium">
          Email
          <input name="email" type="email" required autoComplete="off" className={inputClass} />
        </label>
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded border border-slate-400 px-4 py-2 font-medium disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            disabled={isPending}
            className="rounded bg-accent px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {isPending ? "Đang tạo…" : "Tạo tài khoản"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
