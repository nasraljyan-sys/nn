'use client';

import { useSyncExternalStore } from 'react';

/**
 * Follows a media query. The server cannot know the answer, so the page is served with
 * `onServer` and the browser corrects it as soon as it wakes the page up.
 */
export function useMedia(query: string, onServer = false): boolean {
  return useSyncExternalStore(
    (changed) => {
      const list = matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    () => matchMedia(query).matches,
    () => onServer,
  );
}
