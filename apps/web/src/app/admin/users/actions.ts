"use server";

import type { ApiRequest, ApiResult } from "@/lib/api";
import type { CurrentUser } from "@/lib/redirect-rules";
import { callApiAsUser, endExpiredSession } from "@/lib/session";

export type ActionResult =
  | { ok: true; temporaryPassword?: string }
  | { ok: false; error: string; notFound?: boolean };

type Failure = Extract<ApiResult<unknown>, { ok: false }>;

const INVALID_INPUT = "Thông tin không hợp lệ. Hãy kiểm tra lại họ tên, mã và email.";
const OWN_ACCOUNT = "Không thể làm thao tác này với tài khoản của chính bạn.";
const USER_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function createUser(form: FormData): Promise<ActionResult> {
  const read = (name: string) => String(form.get(name) ?? "").trim();
  const body = {
    role: read("role"),
    name: read("name"),
    code: read("code"),
    email: read("email"),
  };
  // The API would also accept ADMIN, which this page must not create.
  if (body.role !== "STUDENT" && body.role !== "LECTURER") {
    return { ok: false, error: INVALID_INPUT };
  }

  const result = await callApiAsUser<{ temporaryPassword: string }>("/users", {
    method: "POST",
    body,
  });
  if (result.ok) return { ok: true, temporaryPassword: result.data.temporaryPassword };
  if (result.kind === "http" && result.status === 400) return { ok: false, error: INVALID_INPUT };
  if (result.kind === "http" && result.status === 409) {
    return { ok: false, error: "Email hoặc mã đã tồn tại." };
  }
  return toFailure(result);
}

export async function setUserDisabled(id: string, disabled: boolean): Promise<ActionResult> {
  return changeOtherUser(id, "disabled", { method: "PATCH", body: { disabled } });
}

export async function resetPassword(id: string): Promise<ActionResult> {
  return changeOtherUser(id, "reset-password", { method: "POST" });
}

async function changeOtherUser(
  id: string,
  operation: string,
  request: ApiRequest,
): Promise<ActionResult> {
  // The id comes from the browser and becomes part of the API path.
  if (!USER_ID.test(id)) return notFound();

  // The API itself allows an admin to reset their own password, so check here.
  const me = await callApiAsUser<CurrentUser>("/auth/me");
  if (!me.ok) return toFailure(me);
  if (me.data.sub === id) return { ok: false, error: OWN_ACCOUNT };

  const result = await callApiAsUser<{ temporaryPassword: string } | undefined>(
    `/users/${id}/${operation}`,
    request,
  );
  if (result.ok) return { ok: true, temporaryPassword: result.data?.temporaryPassword };
  if (result.kind === "http" && result.status === 404) return notFound();
  return toFailure(result);
}

function notFound(): ActionResult {
  return { ok: false, error: "Tài khoản không còn tồn tại.", notFound: true };
}

async function toFailure(failure: Failure): Promise<ActionResult> {
  if (failure.kind === "http" && failure.status === 401) return endExpiredSession();
  if (failure.kind === "http" && failure.status === 403) {
    return { ok: false, error: "Bạn không có quyền thực hiện thao tác này." };
  }
  return { ok: false, error: "Không kết nối được hệ thống. Thử lại sau." };
}
