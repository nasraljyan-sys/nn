import { oneOf } from '@/lib/campaigns/narrow';

/**
 * Reads an answer of the database value by value; none is trusted to a cast. An answer
 * without something its shape cannot do without reads as null; a value that may be missing,
 * and is not what was expected, reads as null in its place.
 *
 * Pure: no server import.
 */

/** Thrown by `Fields` for a value that must be there; caught by `shaped`, and seen by nobody else. */
const unreadable = Symbol('unreadable');

/** The named values of one answer. The plain readers insist on a value; the others answer null. */
export class Fields {
  constructor(private readonly source: Record<string, unknown>) {}

  private need<T>(value: T | null): T {
    if (value === null) throw unreadable;
    return value;
  }
  /** The value as it came, for a shape the readers below do not cover. */
  raw(name: string): unknown {
    return this.source[name];
  }
  textOrNull(name: string): string | null {
    const value = this.source[name];
    return typeof value === 'string' && value !== '' ? value : null;
  }
  text(name: string): string {
    return this.need(this.textOrNull(name));
  }
  /** A whole number from 0: a count, a version, a position. */
  count(name: string): number {
    return this.need(this.countOrNull(name));
  }
  countOrNull(name: string): number | null {
    const value = this.source[name];
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
  }
  /** A whole number of either sign: the balance of an account the ledger lets go below zero. */
  figure(name: string): number {
    const value = this.source[name];
    return this.need(typeof value === 'number' && Number.isSafeInteger(value) ? value : null);
  }
  flag(name: string): boolean {
    const value = this.source[name];
    return this.need(typeof value === 'boolean' ? value : null);
  }
  oneOrNull<const L extends readonly string[]>(name: string, list: L): L[number] | null {
    return oneOf(list, this.source[name]);
  }
  one<const L extends readonly string[]>(name: string, list: L): L[number] {
    return this.need(oneOf(list, this.source[name]));
  }
  /** The values the reader understands; any other entry is left out. */
  list<T>(name: string, read: (value: unknown) => T | null): T[] {
    const value = this.source[name];
    return this.need(Array.isArray(value) ? value : null).flatMap((entry: unknown) => {
      const item = read(entry);
      return item === null ? [] : [item];
    });
  }
  flagOrNull(name: string): boolean | null {
    const value = this.source[name];
    return typeof value === 'boolean' ? value : null;
  }
  partOrNull<T>(name: string, read: (value: unknown) => T | null): T | null {
    return read(this.source[name]);
  }
  part<T>(name: string, read: (value: unknown) => T | null): T {
    return this.need(read(this.source[name]));
  }
}

/** A function that reads one shape, and answers null for anything else. */
export const shaped =
  <T>(read: (from: Fields) => T) =>
  (value: unknown): T | null => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    try {
      return read(new Fields(value as Record<string, unknown>));
    } catch (error) {
      if (error === unreadable) return null;
      throw error;
    }
  };
