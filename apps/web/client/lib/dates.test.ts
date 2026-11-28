import { describe, expect, it } from 'vitest';
import { dateParts, eventTiming, readingMinutes } from './dates';

describe('client date helpers', () => {
  it('formats event tiles in Vietnam time', () => {
    expect(dateParts('2027-03-01T18:30:00.000Z')).toMatchObject({ day: '02', month: '03' });
    expect(dateParts(null)).toBeNull();
  });

  it('classifies event timing without inventing a schedule', () => {
    const now = new Date('2027-05-10T00:00:00Z');
    expect(eventTiming(null, null, now)).toBe('unscheduled');
    expect(eventTiming('2027-06-01T00:00:00Z', null, now)).toBe('upcoming');
    expect(eventTiming('2027-05-01T00:00:00Z', '2027-05-20T00:00:00Z', now)).toBe('ongoing');
    expect(eventTiming('2027-01-01T00:00:00Z', '2027-01-02T00:00:00Z', now)).toBe('past');
  });

  it('never reports less than one reading minute', () => {
    expect(readingMinutes('')).toBe(1);
    expect(readingMinutes(Array(660).fill('từ').join(' '))).toBe(3);
  });
});
