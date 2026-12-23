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

export function normaliseDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - ARABIC_INDIC_ZERO))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - EXTENDED_ARABIC_INDIC_ZERO))
    .replace(/\u066b/g, '.') // Arabic decimal separator
    .replace(/\u066c/g, ',') // Arabic thousands separator
    .replace(/[\s\u00a0]/g, ' '); // every kind of space, the non-breaking ones too
}

// The whole part is plain digits, or digits grouped in thousands: a first group of one to
// three digits that does not start with zero, then groups of exactly three, all divided by
// the same mark — a comma or a space. A separator is never simply dropped: a comma is the
// decimal mark of many keyboards, and "1,5" read as 15 or "5000,50" as 500,050 would be an
// amount ten or a hundred times the one typed. The fraction follows a dot, nothing else.
const TYPED_AMOUNT = /^(\d+|[1-9]\d{0,2}([, ])\d{3}(?:\2\d{3})*)(?:\.(\d{1,2}))?$/;

/**
 * Parses what a person types in an amount field ("1,240.5", "1240", or the same in Arabic-Indic digits) into halalas.
 * Returns null for anything that is not a non-negative amount with at most two decimals —
 * it never rounds and never guesses what a separator meant, because silently changing a
 * typed amount is worse than rejecting it.
 */
export function parseAmountToHalalas(input: string): Halalas | null {
  const match = TYPED_AMOUNT.exec(normaliseDigits(input.trim()));
  if (!match) return null;
  const digits = (match[1] ?? '').replace(/[, ]/g, '');
  if (digits.length > 13) return null;
  const whole = Number(digits);
  const fraction = Number((match[3] ?? '').padEnd(2, '0'));
  const halalas = whole * 100 + fraction;
  return Number.isSafeInteger(halalas) ? halalas : null;
}
