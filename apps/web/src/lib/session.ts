import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { callApi, type ApiRequest, type ApiResult } from "./api";
import { EXPIRED_LOGIN_PATH, getRedirect, LOGIN_PATH, type CurrentUser } from "./redirect-rules";
import { ACCESS_COOKIE, clearSessionCookies, REFRESH_COOKIE } from "./session-cookies";

/** Calls the API with the visitor's access token. A missing session looks like a 401 from the API. */
export async function callApiAsUser<T>(
  path: string,
  request?: Omit<ApiRequest, "accessToken">,
): Promise<ApiResult<T>> {
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  if (accessToken) return callApi<T>(path, { ...request, accessToken });

  // The proxy leaves a lone refresh cookie only when the API could not refresh it.
  if (store.has(REFRESH_COOKIE)) return { ok: false, kind: "unreachable" };
  return { ok: false, kind: "http", status: 401, message: "No session", errors: [] };
}

/** Returns null when there is no valid session. Throws when the API cannot tell. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const result = await callApiAsUser<CurrentUser>("/auth/me");
  if (result.ok) return result.data;
  if (result.kind === "http" && result.status === 401) return null;
  throw new Error("Current user could not be loaded");
});

/** Every protected page calls this first, with its own path. */
export async function requireUser(path: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    // An access cookie the API rejects means the session ended, for example a disabled account.
    const hadSession = (await cookies()).has(ACCESS_COOKIE);
    redirect(hadSession ? EXPIRED_LOGIN_PATH : LOGIN_PATH);
  }

  const target = getRedirect(path, user);
  if (target) redirect(target);
  return user;
}

/** For Server Actions whose session the API rejected. */
export async function endExpiredSession(): Promise<never> {
  clearSessionCookies(await cookies());
  redirect(EXPIRED_LOGIN_PATH);
}
