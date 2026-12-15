import type { MouseEvent } from "react";
import { getStatusLabel, ROLE_NAMES, type User } from "@/lib/users";
import type { Confirmation } from "./confirm-dialog";

const cellClass = "px-3 py-2";
const actionClass = "rounded border border-slate-400 bg-white px-3 py-1 font-medium";

interface UsersTableProps {
  users: User[];
  currentUserId: string;
  onAction: (event: MouseEvent<HTMLButtonElement>, confirmation: Confirmation) => void;
}

export function UsersTable({ users, currentUserId, onAction }: UsersTableProps) {
  return (
    <div className="mt-6 overflow-x-auto rounded border border-slate-300">
      <table className="w-full text-left whitespace-nowrap">
        <thead className="border-b border-slate-300 bg-slate-50">
          <tr>
            {["Tên", "Mã", "Email", "Vai trò", "Trạng thái", "Thao tác"].map((title) => (
              <th key={title} scope="col" className={`${cellClass} font-semibold`}>
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {users.map((user) => (
            <tr key={user.id}>
              <td className={cellClass}>{user.student?.name ?? user.lecturer?.name ?? "—"}</td>
              <td className={cellClass}>
                {user.student?.studentCode ?? user.lecturer?.lecturerCode ?? "—"}
              </td>
              <td className={cellClass}>{user.email}</td>
              <td className={cellClass}>{ROLE_NAMES[user.role]}</td>
              <td className={`${cellClass} ${user.disabled ? "text-red-700" : ""}`}>
                {getStatusLabel(user)}
              </td>
              <td className={cellClass}>
                {user.id !== currentUserId && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-label={`${user.disabled ? "Mở lại" : "Vô hiệu hóa"} ${user.email}`}
                      onClick={(event) =>
                        onAction(event, { kind: user.disabled ? "enable" : "disable", user })
                      }
                      className={`${actionClass} ${user.disabled ? "" : "text-red-700"}`}
                    >
                      {user.disabled ? "Mở lại" : "Vô hiệu hóa"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Đặt lại mật khẩu ${user.email}`}
                      onClick={(event) => onAction(event, { kind: "reset", user })}
                      className={actionClass}
                    >
                      Đặt lại mật khẩu
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
