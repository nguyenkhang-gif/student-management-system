import assert from "node:assert/strict";
import { test } from "node:test";
import { getRedirect, type CurrentUser } from "./redirect-rules.ts";

const user = (role: CurrentUser["role"], mustChangePassword = false): CurrentUser => ({
  sub: "1",
  email: "user@example.com",
  role,
  mustChangePassword,
});

const cases: [string, string, CurrentUser | null, string | null][] = [
  ["signed out at /", "/", null, "/login"],
  ["signed out on a protected page", "/admin/users", null, "/login"],
  ["signed out on /change-password", "/change-password", null, "/login"],
  ["signed out on /login", "/login", null, null],
  ["must change password at /", "/", user("STUDENT", true), "/change-password"],
  ["must change password on own home", "/student", user("STUDENT", true), "/change-password"],
  ["must change password on another home", "/lecturer", user("STUDENT", true), "/change-password"],
  ["must change password on its page", "/change-password", user("STUDENT", true), null],
  ["may change password by choice", "/change-password", user("STUDENT"), null],
  ["admin at /", "/", user("ADMIN"), "/admin/users"],
  ["lecturer at /", "/", user("LECTURER"), "/lecturer"],
  ["student on /login", "/login", user("STUDENT"), "/student"],
  ["student on own home", "/student", user("STUDENT"), null],
  ["student on the admin page", "/admin/users", user("STUDENT"), "/student"],
  ["admin on the lecturer page", "/lecturer", user("ADMIN"), "/admin/users"],
];

for (const [name, path, visitor, expected] of cases) {
  test(name, () => assert.equal(getRedirect(path, visitor), expected));
}
