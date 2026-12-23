import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, pageOf, rangeOf } from '@/lib/campaigns/paging';

const rows = (count: number) => Array.from({ length: count }, (_, index) => index);

describe('pages of a list', () => {
  it('asks for one row more than a page holds', () => {
    expect(rangeOf(1)).toEqual([0, PAGE_SIZE]);
    expect(rangeOf(3)).toEqual([2 * PAGE_SIZE, 3 * PAGE_SIZE]);
  });

  it('shows a page of rows and knows whether there is another', () => {
    expect(pageOf(rows(PAGE_SIZE + 1), 1)).toEqual({ rows: rows(PAGE_SIZE), page: 1, hasPrevious: false, hasNext: true });
    expect(pageOf(rows(PAGE_SIZE), 2)).toEqual({ rows: rows(PAGE_SIZE), page: 2, hasPrevious: true, hasNext: false });
    expect(pageOf([], 9)).toEqual({ rows: [], page: 9, hasPrevious: true, hasNext: false });
  });
});
