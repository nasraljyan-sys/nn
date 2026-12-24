'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname } from '@/lib/i18n/navigation';
import { directionOf, type Locale } from '@/lib/i18n/routing';
import { useMedia } from '@/lib/use-media';

export { useMedia };

/** A text of the homepage, by its key in `messages/<language>/home.json`. Data files hold these instead of words. */
export type HomeKey = Parameters<ReturnType<typeof useTranslations<'home'>>>[0];
export type Lang = Locale;
export type Motion = 'full' | 'calm';
/** The public page that shows one invented campaign from its brief to its report. */
export const EXAMPLE = '/example-campaign';

/** What every part of the homepage asks for: its texts, the direction, whether it may move, and links to its own sections. */
export function useApp() {
  const lang = useLocale();
  const t = useTranslations('home');
  // Still until the browser says that the visitor has not asked for less motion.
  const motion: Motion = useMedia('(prefers-reduced-motion: no-preference)') ? 'full' : 'calm';
  const home = usePathname() === '/';
  /** A section of the homepage: a jump on the page itself, a full address from any other page. */
  const section = (id: string) => (home ? `#${id}` : `/#${id}`);
  return { t, lang, dir: directionOf(lang), motion, section };
}
