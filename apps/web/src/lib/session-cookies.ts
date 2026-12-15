export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";

const ACCESS_MAX_AGE = 14 * 60;
const REFRESH_MAX_AGE = 60 * 60;

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

const baseOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

interface CookieWriter {
  set(name: string, value: string, options: typeof baseOptions & { maxAge: number }): unknown;
}

export function setSessionCookies(cookies: CookieWriter, tokens: Tokens) {
  cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...baseOptions, maxAge: ACCESS_MAX_AGE });
  cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...baseOptions, maxAge: REFRESH_MAX_AGE });
}

export function clearSessionCookies(cookies: CookieWriter) {
  cookies.set(ACCESS_COOKIE, "", { ...baseOptions, maxAge: 0 });
  cookies.set(REFRESH_COOKIE, "", { ...baseOptions, maxAge: 0 });
}
