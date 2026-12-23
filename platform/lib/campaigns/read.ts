import 'server-only';

interface Answered<T> {
  data: T;
  error: { message: string; code?: string } | null;
}

/**
 * The data of a query, or an exception. Row Level Security answers someone without access
 * with no rows, not with an error — so an error here is a fault of ours, and the page shows
 * its error screen instead of an empty list that looks like the truth. The message is for
 * the server's log; the error screen prints nothing of it.
 */
export function dataOf<T>(what: string, { data, error }: Answered<T>): T {
  if (error) throw new Error(`${what} could not be read: ${error.code ?? ''} ${error.message}`);
  return data;
}

/** Leaves out the rows a narrowing function could not read. */
export function known<T>(rows: (T | null)[]): T[] {
  return rows.filter((row): row is T => row !== null);
}
