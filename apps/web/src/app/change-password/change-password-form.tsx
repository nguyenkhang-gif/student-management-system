"use client";

import { useActionState } from "react";
import type { PasswordChange } from "@/lib/password-rules";
import { changePassword } from "./actions";

export function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(changePassword, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state.formError && (
        <p role="alert" className="text-red-700">
          {state.formError}
        </p>
      )}
      <PasswordField
        name="oldPassword"
        label="Mật khẩu hiện tại"
        autoComplete="current-password"
        error={state.errors?.oldPassword}
      />
      <PasswordField
        name="newPassword"
        label="Mật khẩu mới"
        hint="Ít nhất 6 ký tự"
        autoComplete="new-password"
        error={state.errors?.newPassword}
      />
      <PasswordField
        name="confirmNewPassword"
        label="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        error={state.errors?.confirmNewPassword}
      />
      <button
        disabled={isPending}
        className="w-full rounded bg-accent px-4 py-2 font-semibold text-white disabled:opacity-60"
      >
        {isPending ? "Đang đổi mật khẩu…" : "Đổi mật khẩu"}
      </button>
    </form>
  );
}

interface PasswordFieldProps {
  name: keyof PasswordChange;
  label: string;
  autoComplete: string;
  hint?: string;
  error?: string;
}

function PasswordField({ name, label, autoComplete, hint, error }: PasswordFieldProps) {
  const hintId = hint && `${name}-hint`;
  const errorId = error && `${name}-error`;

  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="password"
        autoComplete={autoComplete}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
        className="mt-1 block w-full rounded border border-slate-400 px-3 py-2 aria-invalid:border-red-700"
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-slate-600">
          {hint}
        </p>
      )}
    </div>
  );
}
