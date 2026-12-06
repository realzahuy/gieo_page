/**
 * Field checks shared by the public forms. Messages are short and say how to fix the value.
 * The API applies the same rules, so these only give earlier feedback.
 */

/** Spaces, dots, dashes and brackets people type inside phone numbers. */
const phoneSeparators = /[\s.\-()]/g;

/**
 * Vietnamese phone number: mobile (03/05/07/08/09 + 8 digits) or landline (02 + 9 digits),
 * written with a leading 0, 84 or +84.
 */
export const vietnamPhone = /^(?:\+84|84|0)(?:[35789]\d{8}|2\d{9})$/;

export function normalizePhone(value: string) {
  return value.replace(phoneSeparators, '');
}

const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const check = {
  fullName(value: string) {
    const length = value.trim().length;
    if (!length) return 'Vui lòng nhập họ tên.';
    if (length < 2) return 'Họ tên cần ít nhất 2 ký tự.';
    return undefined;
  },
  email(value: string) {
    if (!value.trim()) return 'Vui lòng nhập email.';
    if (!email.test(value.trim())) return 'Email chưa đúng định dạng.';
    return undefined;
  },
  /** Optional: an empty value passes. */
  phone(value: string) {
    if (!value.trim()) return undefined;
    if (!vietnamPhone.test(normalizePhone(value))) return 'Số điện thoại chưa hợp lệ.';
    return undefined;
  },
  message(value: string, min = 10) {
    const length = value.trim().length;
    if (!length) return 'Vui lòng nhập nội dung.';
    if (length < min) return `Nội dung cần ít nhất ${min} ký tự.`;
    return undefined;
  },
};
