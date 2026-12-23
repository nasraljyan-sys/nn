'use client';

import { useState } from 'react';

/**
 * The key that makes the same entry sent twice count once. The page makes a new one at every
 * rendering; the form keeps the one it started with until the list it adds to has changed
 * (`entries`), so a retry after a refusal or a lost answer repeats it.
 */
export function useEntryKey(entries: string | number, fresh: string): string {
  const [entry, setEntry] = useState({ entries, key: fresh });
  if (entry.entries === entries) return entry.key;
  setEntry({ entries, key: fresh });
  return fresh;
}
