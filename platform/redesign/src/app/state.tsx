import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'ar' | 'en';
export type Page = 'home' | 'advertiser' | 'clipper' | 'admin' | 'campaign';
export type Motion = 'full' | 'calm';
export interface Route {
  lang: Lang;
  page: Page;
  /** Screen inside a dashboard, e.g. "clips" in #advertiser-clips. Empty for its first screen. */
  sub: string;
}

/** The product name used across the preview. One place, so the final choice is one edit. */
export const BRAND = { ar: 'لقطة', en: 'Laqta' } as const;

const PAGES: Page[] = ['home', 'advertiser', 'clipper', 'admin', 'campaign'];
export const embedded = document.documentElement.dataset.embedded === 'true';

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#/, '').split('-').filter(Boolean);
  const lang: Lang = parts[0] === 'en' ? 'en' : 'ar';
  if (parts[0] === 'en' || parts[0] === 'ar') parts.shift();
  const page = PAGES.find((p) => p === parts[0]) ?? 'home';
  return { lang, page, sub: PAGES.includes(parts[0] as Page) ? parts.slice(1).join('-') : '' };
}
export function toHash(r: Route): string {
  return `#${r.lang === 'en' ? 'en-' : ''}${r.page}${r.sub ? `-${r.sub}` : ''}`;
}

interface AppState extends Route {
  dir: 'rtl' | 'ltr';
  /** Both languages side by side, so neither can be forgotten. */
  t: (ar: string, en: string) => string;
  /** Picks from a stored { ar, en } pair. */
  p: (pair: { ar: string; en: string }) => string;
  go: (page: Page, sub?: string) => void;
  href: (page: Page, sub?: string) => string;
  setLang: (lang: Lang) => void;
  /** What the person chose, and what applies once the device's reduced-motion setting is respected. */
  motionChoice: Motion;
  motion: Motion;
  setMotion: (m: Motion) => void;
}
const Ctx = createContext<AppState | null>(null);
export function useApp(): AppState {
  const value = useContext(Ctx);
  if (!value) throw new Error('useApp outside AppProvider');
  return value;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  const [choice, setChoice] = useState<Motion>('full');
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const onHash = () => {
      const next = parseHash(location.hash);
      setRoute((prev) => {
        // Within the homepage a new `sub` is a place on the same page: Home.tsx scrolls there.
        if (prev.page !== next.page || (prev.sub !== next.sub && !(next.page === 'home' && next.sub))) window.scrollTo(0, 0);
        return next;
      });
    };
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => setReduced(mq.matches);
    const onMessage = (e: MessageEvent) => {
      const data = e.data as { type?: string; motion?: Motion } | null;
      if (data?.type === 'laqta-motion' && (data.motion === 'full' || data.motion === 'calm')) setChoice(data.motion);
    };
    addEventListener('hashchange', onHash);
    mq.addEventListener('change', onMq);
    if (embedded) addEventListener('message', onMessage);
    return () => {
      removeEventListener('hashchange', onHash);
      mq.removeEventListener('change', onMq);
      removeEventListener('message', onMessage);
    };
  }, []);

  const dir = route.lang === 'ar' ? 'rtl' : 'ltr';
  useEffect(() => {
    document.documentElement.lang = route.lang;
    document.documentElement.dir = dir;
  }, [route.lang, dir]);

  const href = useCallback((page: Page, sub = '') => toHash({ lang: route.lang, page, sub }), [route.lang]);
  const go = useCallback((page: Page, sub = '') => { location.hash = toHash({ lang: route.lang, page, sub }); }, [route.lang]);
  const setLang = useCallback((lang: Lang) => { location.hash = toHash({ ...parseHash(location.hash), lang }); }, []);
  const motion: Motion = reduced ? 'calm' : choice;

  const value = useMemo<AppState>(() => ({
    ...route, dir, go, href, setLang, motion, motionChoice: choice, setMotion: setChoice,
    t: (ar, en) => (route.lang === 'ar' ? ar : en),
    p: (pair) => pair[route.lang],
  }), [route, dir, go, href, setLang, motion, choice]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
