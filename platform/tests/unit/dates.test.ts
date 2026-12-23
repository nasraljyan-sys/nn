import { describe, expect, it } from 'vitest';
import { dayEndIso, dayStartIso, isDay, riyadhDayOf, todayInRiyadh } from '@/lib/dates';

describe('Riyadh days', () => {
  it('accepts only a day that exists, written YYYY-MM-DD', () => {
    for (const day of ['2026-12-23', '2024-02-29', '2027-01-01', '0099-03-04']) expect(isDay(day), day).toBe(true);
    for (const value of [
      '2026-02-30',
      '2025-02-29',
      '2026-13-01',
      '2026-00-10',
      '2026-04-31',
      '2026-1-05',
      '26-01-05',
      '2026/01/05',
      '2026-01-05T00:00:00Z',
      ' 2026-01-05',
      '0000-01-01',
      '',
      null,
      undefined,
      20260105,
      new Date('2026-01-05'),
    ]) {
      expect(isDay(value), String(value)).toBe(false);
    }
  });

  it('starts a day at its first moment and ends it at its last second, in Riyadh', () => {
    expect(dayStartIso('2026-12-23')).toBe('2026-12-23T00:00:00+03:00');
    expect(dayEndIso('2026-12-23')).toBe('2026-12-23T23:59:59+03:00');
    // Riyadh is three hours ahead of UTC all year.
    expect(new Date(dayStartIso('2026-12-23')).toISOString()).toBe('2026-12-22T21:00:00.000Z');
    expect(new Date(dayEndIso('2026-12-23')).toISOString()).toBe('2026-12-23T20:59:59.000Z');
    expect(new Date(dayStartIso('2026-07-01')).toISOString()).toBe('2026-06-30T21:00:00.000Z');
  });

  it('writes moments in the shape the terms command asks for', () => {
    // db: ^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$
    const shape = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/;
    expect(dayStartIso('2026-12-23')).toMatch(shape);
    expect(dayEndIso('2026-12-23')).toMatch(shape);
  });

  it('refuses to build a moment from something that is not a day', () => {
    expect(() => dayStartIso('2026-02-30')).toThrow(RangeError);
    expect(() => dayEndIso('tomorrow')).toThrow(RangeError);
    expect(() => dayStartIso('2026-12-23T00:00:00Z')).toThrow(RangeError);
  });

  it('names the Riyadh day of a moment, also near midnight UTC', () => {
    expect(riyadhDayOf('2026-12-22T20:59:59Z')).toBe('2026-12-22');
    expect(riyadhDayOf('2026-12-22T21:00:00Z')).toBe('2026-12-23');
    expect(riyadhDayOf('2026-12-23T00:30:00Z')).toBe('2026-12-23');
    expect(riyadhDayOf('2026-12-31T23:30:00Z')).toBe('2027-01-01');
    expect(riyadhDayOf(new Date('2026-03-01T00:00:00+03:00'))).toBe('2026-03-01');
    expect(() => riyadhDayOf('not a moment')).toThrow(RangeError);
  });

  it('round-trips: both ends of a day fall on that day', () => {
    for (const day of ['2026-01-01', '2026-12-31', '2028-02-29']) {
      expect(riyadhDayOf(dayStartIso(day))).toBe(day);
      expect(riyadhDayOf(dayEndIso(day))).toBe(day);
    }
  });

  it('knows today in Riyadh', () => {
    expect(todayInRiyadh(new Date('2026-12-23T20:59:59Z'))).toBe('2026-12-23');
    expect(todayInRiyadh(new Date('2026-12-23T21:00:00Z'))).toBe('2026-12-24');
    expect(isDay(todayInRiyadh())).toBe(true);
  });
});
