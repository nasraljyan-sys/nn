import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatFileSize, formatPercent } from '@/lib/format';

// Direction marks the platform writes around figures in Arabic; they are not what is tested here.
const plain = (text: string) => text.replace(/[\u200e\u200f\u061c]/g, '');
const arabicIndicDigit = /[\u0660-\u0669\u06f0-\u06f9]/;
const arabicLetter = /[\u0621-\u064a]/;

const KB = 1024;
const MB = 1024 * KB;
const GB = 1024 * MB;

describe('a moment', () => {
  const later = new Date('2027-03-01T09:00:00Z');
  const sameYear = new Date('2026-12-30T09:00:00Z');

  it('shows the day and the time of day in Riyadh, whatever the zone it was written in', () => {
    expect(formatDateTime('2026-12-22T12:05:00Z', 'en', later)).toBe('22 Dec 2026, 15:05');
    expect(formatDateTime('2026-12-22T15:05:00+03:00', 'en', later)).toBe('22 Dec 2026, 15:05');
    expect(formatDateTime(new Date('2026-12-22T21:30:00Z'), 'en', later)).toBe('23 Dec 2026, 00:30');
  });

  it('leaves out the year while it is the present one, by the calendar of Riyadh', () => {
    expect(formatDateTime('2026-12-22T12:05:00Z', 'en', sameYear)).toBe('22 Dec, 15:05');
    expect(formatDateTime('2026-12-31T20:59:00Z', 'en', new Date('2026-12-31T21:01:00Z'))).toBe('31 Dec 2026, 23:59');
    expect(plain(formatDateTime('2026-12-22T12:05:00Z', 'ar', sameYear))).not.toContain('2026');
  });

  it('uses Latin digits, the Gregorian calendar and the name of the month in Arabic', () => {
    const text = plain(formatDateTime('2026-12-22T12:05:00Z', 'ar', later));
    expect(text).toMatch(/^22 ديسمبر 2026/);
    expect(text).toContain('15:05');
    expect(text).not.toMatch(arabicIndicDigit);
  });

  it('writes a day with its year', () => {
    expect(formatDate('2026-12-22T21:30:00Z', 'en')).toBe('23 Dec 2026');
    expect(plain(formatDate('2026-12-22T21:30:00Z', 'ar'))).toBe('23 ديسمبر 2026');
  });
});

describe('a file size', () => {
  it('picks the largest unit that keeps the figure readable', () => {
    expect(formatFileSize(0, 'en')).toBe('0 bytes');
    expect(formatFileSize(1, 'en')).toBe('1 byte');
    expect(formatFileSize(512, 'en')).toBe('512 bytes');
    expect(formatFileSize(1023, 'en')).toBe('1,023 bytes');
    expect(formatFileSize(KB, 'en')).toBe('1 kB');
    expect(formatFileSize(1536, 'en')).toBe('2 kB');
    expect(formatFileSize(MB, 'en')).toBe('1 MB');
    expect(formatFileSize(1.5 * MB, 'en')).toBe('1.5 MB');
    expect(formatFileSize(20.5 * MB, 'en')).toBe('20.5 MB');
    expect(formatFileSize(5.5 * GB, 'en')).toBe('5.5 GB');
    expect(formatFileSize(5000 * GB, 'en')).toBe('5,000 GB');
  });

  it('counts a megabyte as the upload limits do, so a file at its limit reads as the limit', () => {
    expect(formatFileSize(200 * MB, 'en')).toBe('200 MB');
    expect(formatFileSize(10 * MB, 'en')).toBe('10 MB');
    expect(formatFileSize(20 * MB, 'en')).toBe('20 MB');
  });

  it('never shows 1,024 of a unit: the rounded figure decides the unit', () => {
    expect(formatFileSize(MB - 1, 'en')).toBe('1 MB');
    expect(formatFileSize(1_048_500, 'en')).toBe('1 MB');
    expect(formatFileSize(GB - 1, 'en')).toBe('1 GB');
    expect(formatFileSize(KB * 1023.4, 'en')).toBe('1,023 kB');
  });

  it('reads nonsense as nothing', () => {
    for (const bytes of [-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(formatFileSize(bytes, 'en'), String(bytes)).toBe('0 bytes');
    }
  });

  it('names the unit in Arabic words, with Latin digits', () => {
    for (const bytes of [0, 512, KB, 1.5 * MB, 200 * MB, 5.5 * GB]) {
      const text = plain(formatFileSize(bytes, 'ar'));
      expect(text, String(bytes)).toMatch(arabicLetter);
      expect(text, String(bytes)).not.toMatch(arabicIndicDigit);
      expect(text, String(bytes)).not.toMatch(/[A-Za-z]/);
    }
    expect(plain(formatFileSize(1.5 * MB, 'ar'))).toMatch(/^1\.5 /);
    expect(plain(formatFileSize(200 * MB, 'ar'))).toMatch(/^200 /);
  });
});

describe('a percentage', () => {
  it('takes a number of percent and keeps at most two decimals', () => {
    expect(formatPercent(0, 'en')).toBe('0%');
    expect(formatPercent(12.5, 'en')).toBe('12.5%');
    expect(formatPercent(90, 'en')).toBe('90%');
    expect(formatPercent(100, 'en')).toBe('100%');
    expect(formatPercent(33.333, 'en')).toBe('33.33%');
    expect(formatPercent(7.25, 'en')).toBe('7.25%');
    expect(formatPercent(Number.NaN, 'en')).toBe('0%');
  });

  it('uses Latin digits in Arabic', () => {
    expect(plain(formatPercent(12.5, 'ar'))).toBe('12.5%');
    expect(plain(formatPercent(90, 'ar'))).toBe('90%');
    expect(formatPercent(90, 'ar')).not.toMatch(arabicIndicDigit);
  });
});
