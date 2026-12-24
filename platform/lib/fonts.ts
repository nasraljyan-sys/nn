import { preload } from 'react-dom';
import type { Locale } from './i18n/routing';

/**
 * The two files the first screen is written in: titles and running text. Asked for with the page
 * itself, they arrive with the styles, so the text is not drawn once in a stand-in and then again.
 */
const first: Record<Locale, string[]> = {
  ar: [
    new URL('../node_modules/@fontsource/zain/files/zain-arabic-800-normal.woff2', import.meta.url).href,
    new URL('../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2', import.meta.url).href,
  ],
  en: [
    new URL('../node_modules/@fontsource/zain/files/zain-latin-800-normal.woff2', import.meta.url).href,
    new URL('../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-latin-400-normal.woff2', import.meta.url).href,
  ],
};

export function preloadFonts(locale: Locale): void {
  for (const file of first[locale]) preload(file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
}
