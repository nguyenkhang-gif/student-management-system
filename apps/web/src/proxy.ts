import { NextResponse, type NextRequest } from "next/server";
import { callApi } from "@/lib/api";
import { EXPIRED_LOGIN_PATH, LOGIN_PATH } from "@/lib/redirect-rules";
import {
  ACCESS_COOKIE,
  clearSessionCookies,
  REFRESH_COOKIE,
  setSessionCookies,
  type Tokens,
} from "@/lib/session-cookies";
import { createSharedRefresh } from "@/lib/shared-refresh";

const refreshSession = createSharedRefresh((refreshToken) =>
  callApi<Tokens>("/auth/refresh", { method: "POST", body: { refreshToken } }),
);

export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (request.cookies.has(ACCESS_COOKIE) || !refreshToken) return NextResponse.next();

  const result = await refreshSession(refreshToken);

  if (result.ok) {
    // Pass the new tokens to the page being rendered as well as to the browser.
    request.cookies.set(ACCESS_COOKIE, result.data.accessToken);
    request.cookies.set(REFRESH_COOKIE, result.data.refreshToken);
    const response = NextResponse.next({ request: { headers: request.headers } });
    setSessionCookies(response.cookies, result.data);
    return response;
  }

  // The API is down or failing: keep the cookies so the user stays signed in.
  if (result.kind === "unreachable" || result.status !== 401) return NextResponse.next();

  const response = rejectSession(request);
  clearSessionCookies(response.cookies);
  return response;
}

function rejectSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  // Server Actions (POST) cannot follow a redirect from here. They run signed out and redirect themselves.
  if (pathname === LOGIN_PATH || request.method === "POST") {
    request.cookies.delete(REFRESH_COOKIE);
    return NextResponse.next({ request: { headers: request.headers } });
  }
  return NextResponse.redirect(new URL(EXPIRED_LOGIN_PATH, request.url));
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico|status$).*)",
};
