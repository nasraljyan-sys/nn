import { useSyncExternalStore } from 'react';

const query = '(min-width: 48rem)';
const subscribe = (f: () => void) => { const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
/** True from tablet width up, where the answers and the footer lists lie open instead of folding. */
export const useOpenLists = () => useSyncExternalStore(subscribe, () => matchMedia(query).matches);
