import type { CurrentUser } from "./redirect-rules";

export type Role = CurrentUser["role"];

export const ROLE_NAMES: Record<Role, string> = {
  ADMIN: "Giáo vụ",
  LECTURER: "Giảng viên",
  STUDENT: "Sinh viên",
};

export interface User {
  id: string;
  email: string;
  role: Role;
  disabled: boolean;
  mustChangePassword: boolean;
  student: { name: string; studentCode: string } | null;
  lecturer: { name: string; lecturerCode: string } | null;
}

export interface UserList {
  data: User[];
  meta: { total: number; totalPages: number };
}

export interface UserFilters {
  page: number;
  role: Role | null;
  search: string;
}

export const USERS_KEY = "users";

/** Reads the filters from a URL. Values that make no sense fall back to the defaults. */
export function parseUserFilters(params: { get(name: string): string | null }): UserFilters {
  const page = params.get("page") ?? "";
  const role = params.get("role") ?? "";
  return {
    // Very large numbers make the API fail, so they count as garbage too.
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
    role: Object.hasOwn(ROLE_NAMES, role) ? (role as Role) : null,
    // PostgreSQL rejects the null character.
    search: (params.get("search") ?? "").replaceAll("\0", "").trim(),
  };
}

/** Writes the filters as a query string, leaving out the defaults. */
export function toUserQuery({ page, role, search }: UserFilters): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (role) params.set("role", role);
  if (search) params.set("search", search);
  return params.toString();
}

export function getStatusLabel(user: Pick<User, "disabled" | "mustChangePassword">): string {
  if (user.disabled) return "Vô hiệu hóa";
  return user.mustChangePassword ? "Chờ đổi mật khẩu" : "Hoạt động";
}
