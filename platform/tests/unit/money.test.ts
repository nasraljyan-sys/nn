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
    ['12,345', 1234500],
    ['1,234,567.89', 123456789],
    ['١٬٢٣٤٬٥٦٧٫٨٩', 123456789],
    ['٢٫٥', 250],
    ['1 240.50', 124050],
    ['1\u00a0234\u00a0567', 123456700],
    ['0500', 50000],
  ])('%s → %i', (input, expected) => {
    expect(parseAmountToHalalas(input)).toBe(expected);
  });

  // A comma is the decimal mark of many keyboards. It is read as thousands grouping only where
  // it can be nothing else; a fraction is written with a dot.
  it.each(['1,5', '12,50', '2,5', '50,00', '1,2,3', ',5', '1,23,456', '5000,50', '1234,567', '1,2345', '1,240,5', '5,', '1,,240', '٢,٥', '٢٬٥', '1.234,56', '1,240.5,0'])(
    'refuses %j: a comma that is not thousands grouping',
    (input) => {
      expect(parseAmountToHalalas(input)).toBeNull();
    },
  );

  it.each(['0,500', '00,500', '1 5', '12 50', '1 240,500', '1,240 500', '1\u00a05'])('refuses %j: grouping that could be read two ways', (input) => {
    expect(parseAmountToHalalas(input)).toBeNull();
  });

  it('takes at most thirteen digits before the dot, grouped or not', () => {
    expect(parseAmountToHalalas('9,999,999,999,999.99')).toBe(999999999999999);
    expect(parseAmountToHalalas('9999999999999.99')).toBe(999999999999999);
    expect(parseAmountToHalalas('10,000,000,000,000')).toBeNull();
    expect(parseAmountToHalalas('10000000000000')).toBeNull();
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
