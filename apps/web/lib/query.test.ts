import { describe, expect, it } from 'vitest';
import { queryString } from './query';

describe('queryString', () => {
  it('keeps only scalar filter values for shareable URLs', () => {
    expect(queryString({ q: 'di sản', page: '2', ignored: ['a'], empty: '' }).toString()).toBe(
      'q=di+s%E1%BA%A3n&page=2',
    );
  });
});
