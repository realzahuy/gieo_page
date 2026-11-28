import { describe, expect, it } from 'vitest';
import { formatDate, statusLabel } from './format';

describe('format utilities', () => {
  it('formats stored UTC in the Vietnam timezone', () => {
    expect(formatDate('2026-01-01T17:00:00.000Z')).toBe('02/01/2026');
  });

  it('does not present unknown status as a real achievement', () => {
    expect(formatDate(null)).toBe('Chưa xác nhận');
    expect(statusLabel('APPROVED')).toBe('Đã xác nhận');
    expect(statusLabel(null)).toBe('Chưa cập nhật');
  });
});
