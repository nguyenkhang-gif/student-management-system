export interface CurrentUser {
  sub: string;
  email: string;
  role: "ADMIN" | "LECTURER" | "STUDENT";
  mustChangePassword: boolean;
}

export const LOGIN_PATH = "/login";
export const EXPIRED_LOGIN_PATH = "/login?notice=expired";
export const PASSWORD_CHANGED_LOGIN_PATH = "/login?notice=password-changed";
export const CHANGE_PASSWORD_PATH = "/change-password";

export const HOME_PATHS: Record<CurrentUser["role"], string> = {
  ADMIN: "/admin/users",
  LECTURER: "/lecturer",
  STUDENT: "/student",
};

/** Returns where to send the visitor, or null when they may stay on `path`. */
export function getRedirect(path: string, user: CurrentUser | null): string | null {
  if (!user) return path === LOGIN_PATH ? null : LOGIN_PATH;
  if (path === CHANGE_PASSWORD_PATH) return null;
  if (user.mustChangePassword) return CHANGE_PASSWORD_PATH;

  const home = HOME_PATHS[user.role];
  return path === home ? null : home;
}
