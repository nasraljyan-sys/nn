import { getTranslations } from 'next-intl/server';
import { spanOf } from '@/lib/clips/time';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';

/**
 * How a waiting time is drawn on the agency's lists: amber once it is a day old, red once it is
 * three. A matter of colour only. No review time has been promised (PRODUCT-REQUIREMENTS §2),
 * so nothing is called late, and no rule hangs on it.
 */
export function waitTone(since: string, now: Date = new Date()): 'wait' | 'no' | undefined {
  const { unit, count } = spanOf(new Date(since), now);
  if (unit !== 'days') return undefined;
  return count >= 3 ? 'no' : 'wait';
}

const tones = { wait: 'font-semibold text-wait-fg', no: 'font-semibold text-no-fg' } as const;

/**
 * How long something has waited. `sentence` says so in full ("waiting for 3 hours"); without it
 * the span stands alone, under a heading or a label that says what it is. The moment itself is
 * the element's own title.
 */
export async function Waited({ since, locale, sentence = false, plain = false }: { since: string; locale: Locale; sentence?: boolean; /** Takes the colour around it. */ plain?: boolean }) {
  const t = await getTranslations('clipParts.time');
  const { unit, count } = spanOf(new Date(since), new Date());
  const tone = waitTone(since);
  return (
    <time dateTime={since} title={formatDateTime(since, locale)} className={`whitespace-nowrap ${plain || !tone ? '' : tones[tone]}`}>
      {t(`${sentence ? 'waited' : 'span'}.${unit}`, { count, shown: formatCount(count) })}
    </time>
  );
}
