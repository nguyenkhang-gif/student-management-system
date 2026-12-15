"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { validatePasswordChange, type PasswordErrors } from "@/lib/password-rules";
import { EXPIRED_LOGIN_PATH, PASSWORD_CHANGED_LOGIN_PATH } from "@/lib/redirect-rules";
import { callApiAsUser } from "@/lib/session";
import { clearSessionCookies } from "@/lib/session-cookies";

export interface ChangePasswordState {
  errors?: PasswordErrors;
  formError?: string;
}

export async function changePassword(
  _previous: ChangePasswordState,
  form: FormData,
): Promise<ChangePasswordState> {
  const input = {
    oldPassword: String(form.get("oldPassword") ?? ""),
    newPassword: String(form.get("newPassword") ?? ""),
    confirmNewPassword: String(form.get("confirmNewPassword") ?? ""),
  };
  const errors = validatePasswordChange(input);
  if (Object.keys(errors).length > 0) return { errors };

  const result = await callApiAsUser("/auth/change-password", { method: "POST", body: input });
  if (result.ok) {
    // The API has revoked every session of this user.
    clearSessionCookies(await cookies());
    redirect(PASSWORD_CHANGED_LOGIN_PATH);
  }

  if (result.kind === "http" && result.status === 401) {
    clearSessionCookies(await cookies());
    redirect(EXPIRED_LOGIN_PATH);
  }
  if (result.kind === "http" && result.status === 400) {
    return result.message === "Current password is incorrect"
      ? { errors: { oldPassword: "Mật khẩu hiện tại không đúng." } }
      : { formError: "Không đổi được mật khẩu. Hãy kiểm tra lại các ô đã nhập." };
  }
  return { formError: "Không kết nối được hệ thống. Thử lại sau." };
}
