import type { HeritageImageKey } from '@/lib/heritage';

/**
 * The five GIEO activity fields. `value` matches the public API `field` query parameter;
 * labels follow the GIEO 2027 specification. Imagery is illustrative heritage photography.
 */
export const fields = [
  { value: 'heritage', label: 'Di sản văn hóa', image: 'dong-son' },
  { value: 'education', label: 'Giáo dục thế hệ trẻ', image: 'hoi-an' },
  { value: 'arts', label: 'Nghệ thuật & sáng tạo', image: 'bat-trang' },
  { value: 'environment', label: 'Môi trường & bền vững', image: 'terraces' },
  { value: 'community', label: 'Trách nhiệm cộng đồng', image: 'hoi-an' },
] as const satisfies ReadonlyArray<{ value: string; label: string; image: HeritageImageKey }>;

export type FieldValue = (typeof fields)[number]['value'];

export const projectStatuses = [
  { value: 'ACTIVE', label: 'Đang triển khai' },
  { value: 'PLANNED', label: 'Dự kiến' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'PAUSED', label: 'Tạm dừng' },
] as const;

/** Resolves the field for a pillar link such as `/projects?field=arts`. */
export function fieldFromHref(href: string | undefined) {
  const value = href ? new URL(href, 'http://local').searchParams.get('field') : null;
  return fields.find((field) => field.value === value);
}

/** Matches a project's stored field label (Vietnamese) back to the field definition. */
export function fieldFromLabel(label: string | null | undefined) {
  if (!label) return undefined;
  const normalized = label.toLocaleLowerCase('vi');
  return fields.find((field) => field.label.toLocaleLowerCase('vi') === normalized);
}
