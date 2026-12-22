/**
 * Money helpers. Every amount in the system is a whole number of halalas
 * (1 SAR = 100 halalas) — in the database, in every request and in every response.
 * Floating-point arithmetic is never used for money: these functions work on
 * integers and strings only.
 */

export type Halalas = number;

export function assertHalalas(value: number): asserts value is Halalas {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Not a whole, safe number of halalas: ${value}`);
  }
}

function group(whole: number): string {
  return whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** "124050" → "1,240.50". Latin digits in both languages (design system §2.2). */
export function formatAmount(halalas: Halalas): string {
  assertHalalas(halalas);
  const sign = halalas < 0 ? '-' : '';
  const abs = Math.abs(halalas);
  const whole = Math.trunc(abs / 100);
  const fraction = (abs % 100).toString().padStart(2, '0');
  return `${sign}${group(whole)}.${fraction}`;
}

/** Whole numbers such as view counts: 1284000 → "1,284,000". */
export function formatCount(value: number): string {
  if (!Number.isSafeInteger(value)) throw new RangeError(`Not a whole number: ${value}`);
  return `${value < 0 ? '-' : ''}${group(Math.abs(value))}`;
}

// Arabic-Indic (U+0660–0669) and Extended Arabic-Indic (U+06F0–06F9) digits, written as
// escapes so that this file holds no Arabic text (see scripts/check-conventions.mjs).
const ARABIC_INDIC_ZERO = 0x0660;
const EXTENDED_ARABIC_INDIC_ZERO = 0x06f0;

function normaliseDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - ARABIC_INDIC_ZERO))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - EXTENDED_ARABIC_INDIC_ZERO))
    .replace(/\u066b/g, '.') // Arabic decimal separator
    .replace(/[\u066c,\s\u00a0]/g, ''); // thousands separators and spaces
}

/**
 * Parses what a person types in an amount field ("1,240.5", "1240", or the same in Arabic-Indic digits) into halalas.
 * Returns null for anything that is not a non-negative amount with at most two decimals —
 * it never rounds, because silently changing a typed amount is worse than rejecting it.
 */
export function parseAmountToHalalas(input: string): Halalas | null {
  const text = normaliseDigits(input.trim());
  const match = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? '').padEnd(2, '0'));
  const halalas = whole * 100 + fraction;
  return Number.isSafeInteger(halalas) ? halalas : null;
}
