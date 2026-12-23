import type { Locale } from '@/lib/i18n/routing';

const readable = 'max-w-[75ch] whitespace-pre-line [overflow-wrap:anywhere]';

/** The text to show, and whether it is Arabic shown to someone reading in another language. */
function pick(ar: string, en: string | null | undefined, locale: Locale): { text: string; foreign: boolean } {
  if (locale === 'ar') return { text: ar, foreign: false };
  return en?.trim() ? { text: en, foreign: false } : { text: ar, foreign: true };
}

/**
 * Text a person wrote in Arabic and perhaps in English: the reader's language when there is
 * one, otherwise the Arabic, marked as such. Line breaks are kept; nothing in it is ever
 * read as markup. Arabic on an English page is only as wide as it is, so that it stays by the
 * side the page reads from.
 */
export function LongText({ ar, en, locale }: { ar: string; en?: string | null; locale: Locale }) {
  const { text, foreign } = pick(ar, en, locale);
  return (
    <p {...(foreign ? { lang: 'ar', dir: 'rtl' as const } : {})} className={`text-body ${foreign ? 'w-fit' : ''} ${readable}`}>
      {text}
    </p>
  );
}

/**
 * The same choice for a title or a name inside a line: `title_ar` / `title_en`, `name_ar` / `name_en`.
 * The outer span keeps the side of the page: directly inside a flex box the `bdi` would be a
 * block of its own direction, and a title that wraps would sit at the far edge.
 */
export function LocalText({ ar, en, locale }: { ar: string; en?: string | null; locale: Locale }) {
  const { text, foreign } = pick(ar, en, locale);
  return (
    <span>
      <bdi {...(foreign ? { lang: 'ar', dir: 'rtl' as const } : {})}>{text}</bdi>
    </span>
  );
}

/**
 * Text written once, in whatever language the person chose: a reason, a note, an objective.
 * It keeps its own direction, and lines up with the labels around it.
 */
export function FreeText({ text }: { text: string }) {
  return (
    <p className={readable}>
      <bdi>{text}</bdi>
    </p>
  );
}
