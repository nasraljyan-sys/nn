import { getTranslations } from 'next-intl/server';
import { formatAmount, formatCount } from '@/lib/money';
import type { Example, ExampleTerms } from '@/lib/rewards/example';

/** The sum behind an amount, written out: views × rate ÷ 1,000, and the fixed part where there is one. */
export async function Arithmetic({ example, terms, increase = false }: { example: Example; terms: ExampleTerms; /** The views are only those added since an earlier reading. */ increase?: boolean }) {
  const t = await getTranslations('clipperCampaigns.page.example');
  return (
    <span className="text-micro text-muted">
      <bdi dir="ltr" className="num whitespace-nowrap">
        {formatCount(example.counted)} × {formatAmount(terms.rate)} ÷ 1,000
      </bdi>
      {increase ? <> {t('increase')}</> : null}
      {terms.fixed > 0 ? <> {t('fixed', { amount: formatAmount(terms.fixed) })}</> : null}
    </span>
  );
}
