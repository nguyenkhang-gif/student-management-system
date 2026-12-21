import assert from "node:assert/strict";
import { test } from "node:test";
import { validatePasswordChange, type PasswordErrors } from "./password-rules.ts";

const cases: [string, [string, string, string], (keyof PasswordErrors)[]][] = [
  ["valid input", ["current", "abcdef", "abcdef"], []],
  ["missing current password", ["", "abcdef", "abcdef"], ["oldPassword"]],
  ["new password with 5 characters", ["current", "abcde", "abcde"], ["newPassword"]],
  ["three emoji are three characters", ["current", "😀😀😀", "😀😀😀"], ["newPassword"]],
  ["same as the current password", ["current", "current", "current"], ["newPassword"]],
  ["entries differ", ["current", "abcdef", "abcdeF"], ["confirmNewPassword"]],
  ["spaces are not trimmed", ["current", "abcdef", "abcdef "], ["confirmNewPassword"]],
  ["several errors at once", ["", "abc", "abd"], ["oldPassword", "newPassword", "confirmNewPassword"]],
];

for (const [name, [oldPassword, newPassword, confirmNewPassword], expected] of cases) {
  test(name, () => {
    const errors = validatePasswordChange({ oldPassword, newPassword, confirmNewPassword });
    assert.deepEqual(Object.keys(errors), expected);
  });
}
