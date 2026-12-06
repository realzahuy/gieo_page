/** Same rule as the API's StrongPassword: 8+ characters, lower and upper case, digit, symbol. */
export const PASSWORD_HINT = 'Ít nhất 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.';
export const PASSWORD_MIN = 8;

export function isStrongPassword(value: string) {
  return (
    value.length >= PASSWORD_MIN &&
    /[a-z]/u.test(value) &&
    /[A-Z]/u.test(value) &&
    /\d/u.test(value) &&
    /[^A-Za-z\d]/u.test(value)
  );
}
