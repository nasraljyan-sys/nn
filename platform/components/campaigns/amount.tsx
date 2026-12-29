import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount, type Halalas } from '@/lib/money';
import { SimulatedChip } from '@/components/ui/chips';

const sizes = {
  inherit: { figure: 'text-[1.12em] leading-tight font-extrabold', currency: 'text-[0.85em]' },
  stat: { figure: 't-stat', currency: 'text-label font-medium' },
  stage: { figure: 't-stat-xl', currency: 'text-body font-medium' },
  strip: { figure: 'text-[19px] leading-tight font-extrabold', currency: 'text-micro font-medium' },
  key: { figure: 'text-[27px] leading-tight font-black md:text-[30px]', currency: 'text-label font-medium' },
} as const;

/**
 * An amount with its currency, never broken over two lines. Money that did not really move
 * says so beside the figure (`simulated`); an amount nobody has set is a dash, not a zero.
 * It takes the colour around it, so it reads on the blue stage too.
 */
export async function Amount({
  halalas,
  simulated = false,
  size = 'inherit',
}: {
  halalas: Halalas | null;
  /** The figure reads the same in both languages; the currency follows the page. */
  locale: Locale;
  simulated?: boolean;
  /** `stat` for a card's figure, `stage` for the key number of a screen; `strip` and `key` for a row of figures under a title and the first of them. */
  size?: keyof typeof sizes;
}) {
  const t = await getTranslations('campaignParts');
  const tc = await getTranslations('common');
  if (halalas === null) {
    return (
      <span>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t('amount.notSet')}</span>
      </span>
    );
  }
  const figure = (
    <span className="whitespace-nowrap">
      <span dir="ltr" className={`num ${sizes[size].figure}`}>
        {formatAmount(halalas)}
      </span>{' '}
      <span className={sizes[size].currency}>{tc('currency')}</span>
    </span>
  );
  if (!simulated) return figure;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {figure}
      <SimulatedChip />
    </span>
  );
}
