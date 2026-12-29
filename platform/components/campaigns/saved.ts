'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

/** The campaigns a visitor saved. They stay in this browser: a demo campaign is never written to the platform. */
const KEY = 'laqta-saved-campaigns';
const CHANGED = 'laqta-saved';
let lost = ''; // what is saved when the browser refuses to keep anything

const read = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return lost; } };
const listen = (changed: () => void) => {
  addEventListener(CHANGED, changed);
  addEventListener('storage', changed); // another tab
  return () => { removeEventListener(CHANGED, changed); removeEventListener('storage', changed); };
};

export function useSaved() {
  const text = useSyncExternalStore(listen, read, () => '');
  const saved = useMemo(() => new Set(text.split(' ').filter(Boolean)), [text]);
  const toggle = useCallback((id: string) => {
    const next = new Set(read().split(' ').filter(Boolean));
    if (!next.delete(id)) next.add(id);
    lost = [...next].join(' ');
    try { localStorage.setItem(KEY, lost); } catch { /* kept for this visit only */ }
    dispatchEvent(new Event(CHANGED));
  }, []);
  return { saved, toggle };
}
