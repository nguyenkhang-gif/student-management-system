"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { callApi, type ApiResult } from "@/lib/api";
import { getRedirect, LOGIN_PATH, type CurrentUser } from "@/lib/redirect-rules";
import { setSessionCookies, type Tokens } from "@/lib/session-cookies";

export interface LoginState {
  email: string;
  error?: string;
}

export async function login(_previous: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");

  const tokens = await callApi<Tokens>("/auth/login", { method: "POST", body: { email, password } });
  if (!tokens.ok) return { email, error: getErrorMessage(tokens) };

  const user = await callApi<CurrentUser>("/auth/me", { accessToken: tokens.data.accessToken });
  if (!user.ok) return { email, error: getErrorMessage(user) };

  setSessionCookies(await cookies(), tokens.data);
  redirect(getRedirect(LOGIN_PATH, user.data) ?? "/");
}

function getErrorMessage(failure: Extract<ApiResult<unknown>, { ok: false }>) {
  if (failure.kind === "http") {
    if (failure.status === 401) return "Email hoặc mật khẩu không đúng.";
    if (failure.status === 400) return "Email hoặc mật khẩu không hợp lệ.";
  }
  return "Không kết nối được hệ thống. Thử lại sau.";
}
