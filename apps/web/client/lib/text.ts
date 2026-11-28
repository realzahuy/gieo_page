/** "NỐI DI SẢN" → "Nối di sản" using Vietnamese casing rules. */
export function sentenceCase(value: string) {
  const lower = value.trim().toLocaleLowerCase('vi');
  return lower.charAt(0).toLocaleUpperCase('vi') + lower.slice(1);
}
