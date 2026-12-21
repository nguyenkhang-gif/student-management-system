"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useActionState, useEffect } from "react";
import { login } from "./actions";

const inputClass = "mt-1 block w-full rounded border border-slate-400 px-3 py-2";

export function LoginForm({ notice }: { notice?: string }) {
  const [state, formAction, isPending] = useActionState(login, { email: "" });
  const queryClient = useQueryClient();

  // Logout and expired sessions all end here, so the next user never sees the previous user's data.
  useEffect(() => queryClient.clear(), [queryClient]);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state.error ? (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      ) : (
        notice && <p role="status">{notice}</p>
      )}
      <label className="block font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </label>
      <label className="block font-medium">
        Mật khẩu
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </label>
      <button
        disabled={isPending}
        className="w-full rounded bg-accent px-4 py-2 font-semibold text-white disabled:opacity-60"
      >
        {isPending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
