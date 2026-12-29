'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { inputClass } from '@/components/ui/field';
import { formatAmount, formatCount, normaliseDigits } from '@/lib/money';
import { exampleOf, exampleRange, type ExampleTerms } from '@/lib/rewards/example';

const MOST = 9_999_999;
// The box is 44px tall for a finger; what is drawn in it is a thin line and its handle.
const slider =
  'h-11 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-blue-600 [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-line [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-line [&::-webkit-slider-thumb]:-mt-[7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600';

/** What so many views would come to under this campaign's prices: the arithmetic shown, and said to be an example. */
export function RewardCalculator({ terms }: { terms: ExampleTerms }) {
  const t = useTranslations('clipperCampaigns.page.example');
  const tc = useTranslations('common');
  const id = useId();
  const end = exampleRange(terms);
  const [views, setViews] = useState(() => Math.round((end * 3) / 10));
  const { counted, fromViews, total, belowMinimum, capped } = exampleOf(views, terms);
  const type = (typed: string) => {
    const digits = normaliseDigits(typed).replace(/\D/g, '').slice(0, 7);
    setViews(Math.min(MOST, Number(digits || '0')));
  };
  return (
    <div className="grid min-w-0 gap-x-8 gap-y-4 md:grid-cols-2 md:items-end">
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor={id} className="text-small font-semibold">
          {t('views')}
        </label>
        <input id={id} type="text" inputMode="numeric" autoComplete="off" dir="ltr" value={formatCount(views)} onChange={(event) => type(event.target.value)} className={`num ${inputClass} text-[18px] font-extrabold md:text-[18px] rtl:text-end`} />
        <input type="range" aria-label={t('views')} aria-valuetext={formatCount(views)} min={0} max={end} step={end / 100} value={Math.min(views, end)} onChange={(event) => setViews(Number(event.target.value))} className={slider} />
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:border-s md:border-line-soft md:ps-8" role="status">
        <p className="text-label text-muted">{t('result')}</p>
        <p className="whitespace-nowrap">
          <span className="num t-stat-xl">{formatAmount(total)}</span> <span className="text-body font-medium">{tc('currency')}</span>
        </p>
        <p className="text-label text-muted">
          <bdi dir="ltr" className="num font-bold whitespace-nowrap text-ink">
            {formatCount(counted)} × {formatAmount(terms.rate)} ÷ 1,000 = {formatAmount(fromViews)}
          </bdi>
          {terms.fixed > 0 ? <span className="block">{t('fixed', { amount: formatAmount(terms.fixed) })}</span> : null}
          {belowMinimum ? <span className="block">{t('below', { views: formatCount(terms.minViews) })}</span> : null}
          {!belowMinimum && terms.excessOnly && terms.minViews > 0 ? <span className="block">{t('excess', { views: formatCount(terms.minViews) })}</span> : null}
          {capped ? <span className="block">{t(capped === 'clip' ? 'capped' : 'cappedClipper')}</span> : null}
        </p>
      </div>
      <p className="text-label text-muted md:col-span-2">{t('note')}</p>
    </div>
  );
}
