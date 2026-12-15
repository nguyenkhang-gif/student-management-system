export interface PasswordChange {
  oldPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export type PasswordErrors = Partial<Record<keyof PasswordChange, string>>;

const MIN_LENGTH = 6;

/** Returns one message per invalid field, or an empty object when everything is valid. */
export function validatePasswordChange(input: PasswordChange): PasswordErrors {
  const { oldPassword, newPassword, confirmNewPassword } = input;
  const errors: PasswordErrors = {};

  if (!oldPassword) errors.oldPassword = "Hãy nhập mật khẩu hiện tại.";

  // Like the API, count an emoji as one character.
  if ([...newPassword].length < MIN_LENGTH) {
    errors.newPassword = `Mật khẩu mới phải có ít nhất ${MIN_LENGTH} ký tự.`;
  } else if (newPassword === oldPassword) {
    errors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại.";
  }

  if (confirmNewPassword !== newPassword) {
    errors.confirmNewPassword = "Hai lần nhập mật khẩu mới không giống nhau.";
  }
  return errors;
}
