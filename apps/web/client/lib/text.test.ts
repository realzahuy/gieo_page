import { describe, expect, it } from 'vitest';
import { sentenceCase } from './text';

describe('sentenceCase', () => {
  it('lowercases Vietnamese uppercase text and capitalises the first letter', () => {
    expect(sentenceCase('NỐI DI SẢN')).toBe('Nối di sản');
    expect(sentenceCase(' ĐỊNH HƯỚNG ')).toBe('Định hướng');
  });
});
