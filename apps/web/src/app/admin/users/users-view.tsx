"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { EXPIRED_LOGIN_PATH } from "@/lib/redirect-rules";
import {
  parseUserFilters,
  ROLE_NAMES,
  toUserQuery,
  USERS_KEY,
  type Role,
  type UserFilters,
  type UserList,
} from "@/lib/users";
import { ConfirmDialog, type Confirmation } from "./confirm-dialog";
import { CreateUserDialog } from "./create-user-dialog";
import { UsersTable } from "./users-table";

const buttonClass = "rounded border border-slate-400 px-4 py-2 font-medium disabled:opacity-50";
const inputClass = "mt-1 block w-full rounded border border-slate-400 bg-white px-3 py-2";

class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

async function fetchUsers(filters: UserFilters, signal: AbortSignal): Promise<UserList> {
  const response = await fetch(`/api/users?${toUserQuery(filters)}`, { signal });
  if (!response.ok) throw new HttpError(response.status);
  return response.json();
}

// The history API changes the URL without rendering the page on the server again,
// so a list that is still fresh in the cache causes no API call.
const toUrl = (filters: UserFilters) => `/admin/users?${toUserQuery(filters)}`;
const showFilters = (filters: UserFilters) => window.history.pushState(null, "", toUrl(filters));

export function UsersView({ currentUserId }: { currentUserId: string }) {
  const router = useRouter();
  const filters = parseUserFilters(useSearchParams());
  const [dialog, setDialog] = useState<"create" | Confirmation | null>(null);

  const { data, error, isPlaceholderData, isFetching, refetch } = useQuery({
    queryKey: [USERS_KEY, filters],
    queryFn: ({ signal }) => fetchUsers(filters, signal),
    placeholderData: keepPreviousData,
  });

  const status = error instanceof HttpError ? error.status : undefined;
  useEffect(() => {
    if (status === 401) router.replace(EXPIRED_LOGIN_PATH);
  }, [status, router]);

  const lastPage = Math.max(1, data?.meta.totalPages ?? 1);
  const isPastEnd = data !== undefined && !isPlaceholderData && filters.page > lastPage;
  const lastPageUrl = isPastEnd ? toUrl({ ...filters, page: lastPage }) : null;
  useEffect(() => {
    if (lastPageUrl) window.history.replaceState(null, "", lastPageUrl);
  }, [lastPageUrl]);

  function openDialog(event: MouseEvent<HTMLButtonElement>, next: "create" | Confirmation) {
    // Safari does not focus a clicked button, and the dialog returns focus to the focused element.
    event.currentTarget.focus();
    setDialog(next);
  }
  const closeDialog = () => setDialog(null);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Tài khoản</h1>
        <button
          type="button"
          onClick={(event) => openDialog(event, "create")}
          className="rounded bg-accent px-4 py-2 font-semibold text-white"
        >
          Tạo tài khoản
        </button>
      </div>

      <FilterForm filters={filters} />

      {error && (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-4">
          <p className="text-red-700">
            {status === 403
              ? "Bạn không có quyền xem danh sách này."
              : "Không tải được danh sách. Thử lại sau."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className={buttonClass}
          >
            Thử lại
          </button>
        </div>
      )}

      {!error && (!data || isPastEnd) && <p className="mt-6 text-slate-600">Đang tải…</p>}

      {data && !isPastEnd && data.meta.total === 0 && (
        <div className="mt-6">
          <p>Không tìm thấy tài khoản phù hợp</p>
          <button
            type="button"
            onClick={() => showFilters({ page: 1, role: null, search: "" })}
            className={`mt-4 ${buttonClass}`}
          >
            Xóa bộ lọc
          </button>
        </div>
      )}

      {data && !isPastEnd && data.meta.total > 0 && (
        <div aria-busy={isPlaceholderData} className={isPlaceholderData ? "opacity-60" : undefined}>
          <UsersTable users={data.data} currentUserId={currentUserId} onAction={openDialog} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p>{data.meta.total} tài khoản</p>
            <nav aria-label="Phân trang" className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Trang trước"
                disabled={filters.page <= 1}
                onClick={() => showFilters({ ...filters, page: filters.page - 1 })}
                className={buttonClass}
              >
                ‹
              </button>
              <span aria-live="polite">
                Trang {filters.page} / {lastPage}
              </span>
              <button
                type="button"
                aria-label="Trang sau"
                disabled={isPlaceholderData || filters.page >= lastPage}
                onClick={() => showFilters({ ...filters, page: filters.page + 1 })}
                className={buttonClass}
              >
                ›
              </button>
            </nav>
          </div>
        </div>
      )}

      {dialog === "create" && <CreateUserDialog onClose={closeDialog} />}
      {dialog && dialog !== "create" && (
        <ConfirmDialog confirmation={dialog} onClose={closeDialog} />
      )}
    </>
  );
}

function FilterForm({ filters: { role, search } }: { filters: UserFilters }) {
  const searchRef = useRef<HTMLInputElement>(null);
  const roleRef = useRef<HTMLSelectElement>(null);

  // Back, forward and "Xóa bộ lọc" change the URL, and the fields must follow it.
  useEffect(() => {
    if (searchRef.current) searchRef.current.value = search;
    if (roleRef.current) roleRef.current.value = role ?? "";
  }, [role, search]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    showFilters({
      page: 1,
      role: (form.get("role") as Role) || null,
      search: String(form.get("search")).trim(),
    });
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="mt-6 flex flex-wrap items-end gap-4">
      <label className="w-full font-medium sm:w-72">
        Tìm theo tên hoặc mã
        <input ref={searchRef} name="search" defaultValue={search} className={inputClass} />
      </label>
      <label className="font-medium">
        Vai trò
        <select ref={roleRef} name="role" defaultValue={role ?? ""} className={inputClass}>
          <option value="">Tất cả vai trò</option>
          {Object.entries(ROLE_NAMES).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button className={buttonClass}>Tìm</button>
    </form>
  );
}
