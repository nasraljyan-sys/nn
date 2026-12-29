import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { BudgetBar } from '@/components/ui/budget-bar';

interface Money {
  budget: number;
  spent: number;
  reserved: number;
  /** The ledger's own figure: after settlement nothing is left, whatever was not spent. */
  remaining: number;
}

function Key({ label, swatch, className = '', children }: { label: string; swatch?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${className}`}>
      <dt className="text-micro flex items-center gap-1.5 text-muted">
        {swatch ? <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${swatch}`} /> : null}
        {label}
      </dt>
      <dd className="leading-8 md:leading-10">{children}</dd>
    </div>
  );
}

/**
 * Where a rewards budget stands, straight on the page under its title: spent first, then what
 * is held and what is left, the bar, and what a thousand views cost beside what was agreed.
 * The figures are the ledger's; nothing here adds or divides one.
 */
export async function MoneyStrip({
  money,
  cost,
  pricing,
  simulated,
  note,
  locale,
}: {
  money: Money;
  /** Null until a reading is approved. */
  cost: number | null;
  /** What was agreed, where the figures are one campaign's. */
  pricing?: { rate_per_1000: number | null; fixed_reward: number | null } | null;
  simulated: boolean;
  note?: ReactNode;
  locale: Locale;
}) {
  const t = await getTranslations('results.strip');
  const tp = await getTranslations('results.performance');
  const tc = await getTranslations('common');
  const held = (className: string) => (
    <Key className={className} swatch="bg-blue-300" label={tc('budget.reserved')}>
      <Amount halalas={money.reserved} size="strip" locale={locale} />
    </Key>
  );
  const left = (className: string) => (
    <Key className={className} swatch="bg-line ring-1 ring-muted/30 ring-inset" label={tc('budget.remaining')}>
      <Amount halalas={money.remaining} size="strip" locale={locale} />
    </Key>
  );
  const rate = pricing?.rate_per_1000 ?? null;
  const fixed = pricing?.fixed_reward ?? null;
  return (
    <section aria-label={t('label')} className="grid items-start gap-x-9 gap-y-3 border-y border-line py-3.5 md:py-4 desk:grid-cols-[minmax(0,1fr)_auto]">
      <div className="flex min-w-0 flex-col gap-3">
        <dl className="flex flex-wrap items-end justify-between gap-x-5 gap-y-1">
          <Key swatch="bg-blue-600" label={tc('budget.spent')}>
            <Amount halalas={money.spent} size="key" locale={locale} />
          </Key>
          {held('max-sm:hidden')}
          {left('max-sm:hidden')}
          <Key label={t('budget')}>
            <Amount halalas={money.budget} size="strip" simulated={simulated} locale={locale} />
          </Key>
        </dl>
        <BudgetBar
          compact
          spent={money.spent}
          reserved={money.reserved}
          total={money.budget}
          currency={tc('currency')}
          labels={{ spent: tc('budget.spent'), reserved: tc('budget.reserved'), remaining: tc('budget.remaining') }}
        />
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:flex sm:flex-wrap sm:gap-x-9 desk:row-span-2 desk:h-full desk:border-s desk:border-line desk:ps-9">
        {held('sm:hidden')}
        {left('sm:hidden')}
        <Key label={t('cost')}>{cost === null ? <span className="text-small text-muted">{tp('noCost')}</span> : <Amount halalas={cost} size="key" simulated={simulated} locale={locale} />}</Key>
        {rate !== null ? (
          <Key label={t('rate')}>
            <Amount halalas={rate} size="strip" locale={locale} />
          </Key>
        ) : null}
        {fixed !== null && fixed > 0 ? (
          <Key label={t(rate === null ? 'fixedOnly' : 'fixed')}>
            <Amount halalas={fixed} size="strip" locale={locale} />
          </Key>
        ) : null}
      </dl>
      {note ? <p className="text-micro text-muted desk:col-start-1 desk:row-start-2">{note}</p> : null}
    </section>
  );
}
