import type { Page } from './types';

/** Rows on one page of a list. */
export const PAGE_SIZE = 50;

/**
 * The first and last row to ask the database for, counted from 0, both included: one more
 * than the page holds, so that a next page is known to exist without counting every row.
 */
export function rangeOf(page: number): [from: number, to: number] {
  const from = (page - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE];
}

/** The page made of what that range returned. */
export function pageOf<T>(rows: T[], page: number): Page<T> {
  return { rows: rows.slice(0, PAGE_SIZE), page, hasPrevious: page > 1, hasNext: rows.length > PAGE_SIZE };
}
