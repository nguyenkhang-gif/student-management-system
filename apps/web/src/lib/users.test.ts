import assert from "node:assert/strict";
import { test } from "node:test";
import { getStatusLabel, parseUserFilters, toUserQuery, type UserFilters } from "./users.ts";

const defaults: UserFilters = { page: 1, role: null, search: "" };

const parseCases: [string, Partial<UserFilters>][] = [
  ["", {}],
  ["page=3&role=STUDENT&search=SV01", { page: 3, role: "STUDENT", search: "SV01" }],
  ["page=0", {}],
  ["page=-2", {}],
  ["page=1.5", {}],
  ["page=abc", {}],
  ["page=1e9", {}],
  ["page=99999999999999", {}],
  ["role=student", {}],
  ["role=constructor", {}],
  ["search=%20%20Nguy%E1%BB%85n%20", { search: "Nguyễn" }],
  ["search=a%00b", { search: "ab" }],
  ["other=1", {}],
];

for (const [query, expected] of parseCases) {
  test(`parse "${query}"`, () => {
    assert.deepEqual(parseUserFilters(new URLSearchParams(query)), { ...defaults, ...expected });
  });
}

test("default filters give an empty query", () => {
  assert.equal(toUserQuery(defaults), "");
});

test("filters survive a round trip through the URL", () => {
  const filters: UserFilters = { page: 2, role: "LECTURER", search: "a&b = ễ" };
  assert.deepEqual(parseUserFilters(new URLSearchParams(toUserQuery(filters))), filters);
});

test("status: disabled comes before a pending password change", () => {
  assert.equal(getStatusLabel({ disabled: true, mustChangePassword: true }), "Vô hiệu hóa");
  assert.equal(getStatusLabel({ disabled: true, mustChangePassword: false }), "Vô hiệu hóa");
  assert.equal(getStatusLabel({ disabled: false, mustChangePassword: true }), "Chờ đổi mật khẩu");
  assert.equal(getStatusLabel({ disabled: false, mustChangePassword: false }), "Hoạt động");
});
