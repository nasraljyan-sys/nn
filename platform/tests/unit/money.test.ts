import { describe, expect, it } from 'vitest';
import { formatAmount, formatCount, parseAmountToHalalas } from '@/lib/money';

describe('formatAmount', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [50, '0.50'],
    [100, '1.00'],
    [124050, '1,240.50'],
    [100000000, '1,000,000.00'],
    [-38600, '-386.00'],
  ])('%i halalas → %s', (halalas, expected) => {
    expect(formatAmount(halalas)).toBe(expected);
  });

  it('is exact where floating point is not', () => {
    // 0.1 + 0.2 !== 0.3 in floating point; in halalas it is simply 10 + 20.
    expect(formatAmount(10 + 20)).toBe('0.30');
    expect(formatAmount(9007199254740991)).toBe('90,071,992,547,409.91');
  });

  it('refuses fractions of a halala and unsafe numbers', () => {
    expect(() => formatAmount(10.5)).toThrow(RangeError);
    expect(() => formatAmount(Number.NaN)).toThrow(RangeError);
    expect(() => formatAmount(2 ** 60)).toThrow(RangeError);
  });
});

describe('formatCount', () => {
  it('groups thousands with Latin digits', () => {
    expect(formatCount(1284000)).toBe('1,284,000');
    expect(formatCount(999)).toBe('999');
    expect(() => formatCount(1.5)).toThrow(RangeError);
  });
});

describe('parseAmountToHalalas', () => {
  it.each([
    ['1240.50', 124050],
    ['1,240.50', 124050],
    ['1240.5', 124050],
    ['1240', 124000],
    ['0.05', 5],
    ['  750 ', 75000],
    ['١٢٤٠٫٥٠', 124050],
    ['١٬٢٤٠', 124000],
    ['۵۰', 5000],
  ])('%s → %i', (input, expected) => {
    expect(parseAmountToHalalas(input)).toBe(expected);
  });

  it.each(['', 'abc', '-5', '1.234', '1..2', '.5', '5.', '1e3', '12 SAR', '99999999999999999999'])(
    'rejects %j instead of guessing',
    (input) => {
      expect(parseAmountToHalalas(input)).toBeNull();
    },
  );

  it('round-trips with formatAmount', () => {
    for (const halalas of [0, 1, 99, 100, 101, 124050, 75000000, 123456789012]) {
      expect(parseAmountToHalalas(formatAmount(halalas))).toBe(halalas);
    }
  });
});
