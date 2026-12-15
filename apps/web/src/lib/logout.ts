"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { callApi } from "./api";
import { LOGIN_PATH } from "./redirect-rules";
import { clearSessionCookies, REFRESH_COOKIE } from "./session-cookies";

export async function logout() {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (refreshToken) await callApi("/auth/logout", { method: "POST", body: { refreshToken } });

  clearSessionCookies(store);
  redirect(LOGIN_PATH);
}
