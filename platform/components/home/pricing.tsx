'use client';

import { startTransition, useState } from 'react';
import { useApp } from './app';
import { formatAmount, formatCount, viewsCovered } from './rules';
import { Icon } from './icons';
import { CalculatorDialog } from './calculator';
import { Head, Section, TileButton, TileLink } from './base';

/** An example rate and an example average, in one place. Neither is a price of ours. */
const RATE = 500;
const PER_CLIP = 50000;
const BUDGETS = [500000, 1000000, 2500000, 5000000];
const riyals = (h: number) => formatAmount(h).replace(/\.00$/, '');

export function Pricing() {
  const { t, section } = useApp();
  const [open, setOpen] = useState(false);
  const includes = [
    t('pricing.briefWrittenTermsApproveBefore'),
    t('pricing.clippersWhoseAccountsHaveReviewed'),
    t('pricing.postingPlatformsPickBrief'),
    t('pricing.humanReviewWrittenReasonPer'),
    t('pricing.approvedViewsOnlyOnesCounted'),
    t('pricing.sourceReadingTimeBesideEvery'),
    t('pricing.dashboardShowingWhatSpentHeld'),
    t('pricing.closingReportUnspentBudgetYours'),
  ];
  const th = 'pb-3 text-small font-medium text-muted';
  return (
    <Section id="pricing">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('pricing.pricing')} title={t('pricing.approvedViewsSetPrice')}
            sub={<span className="block text-balance">{t('pricing.setRewardsBudgetAgreeRate')}</span>} />
          <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-14 lg:mt-[84px] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-x-[120px] xl:px-8">
            <div data-reveal className="flex flex-col">
              <h3 id="pricing-table" className="h-item">{t('pricing.whatBudgetCovers')}</h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">{t('pricing.exampleSarPer1000', { RATE: formatAmount(RATE), CLIP: formatCount(PER_CLIP) })}</p>
              <table aria-labelledby="pricing-table" className="mt-6 w-full border-collapse text-start lg:flex-1">
                <thead><tr className="border-b border-line align-bottom">
                  <th scope="col" className={`${th} text-start`}>{t('pricing.rewardsBudget')}</th>
                  <th scope="col" className={`${th} px-3 text-start`}>{t('pricing.viewsCovers')}</th>
                  <th scope="col" className={`${th} text-end`}>{t('pricing.clipsRoughly')}</th>
                </tr></thead>
                <tbody>
                  {BUDGETS.map((b) => { const views = viewsCovered(b, RATE), n = Math.floor(views / PER_CLIP); return (
                    <tr key={b} className="border-b border-line-soft">
                      <th scope="row" className="py-4 text-start text-[16px] font-normal whitespace-nowrap md:py-5"><span className="inline-flex items-baseline gap-1.5"><span className="fig text-[20px] md:text-[23px]">{riyals(b)}</span><span className="text-[13px] text-muted">{t('pricing.sar')}</span></span></th>
                      <td className="px-3 py-4 md:py-5"><span className="fig text-[18px] font-bold! text-muted md:text-[20px]">{formatCount(views)}</span></td>
                      <td className="py-4 text-end text-[15px] font-semibold whitespace-nowrap text-blue-700 md:py-5 md:text-[16px]">{t('parts.clipsCount', { count: n, shown: formatCount(n) })}</td>
                    </tr>); })}
                </tbody>
              </table>
              <TileButton wide aria-haspopup="dialog" onClick={() => startTransition(() => setOpen(true))} className="mt-8">{t('pricing.workOutOwnBudget')}</TileButton>
              <p className="mx-auto mt-5 max-w-[68ch] text-center text-small leading-6 text-balance text-muted">{t('pricing.workedArithmeticNotPriceList')}</p>
            </div>

            <div data-reveal className="flex flex-col">
              <h3 className="h-item">{t('pricing.everyCampaignIncludes')}</h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">{t('pricing.noPackagesNoTiersSmall')}</p>
              <ul className="mt-6 grid flex-1 content-between gap-3.5">
                {includes.map((x) => <li key={x} className="flex items-start gap-3 text-[15px] leading-6 md:text-[16px]"><span className="grid size-6 shrink-0 place-items-center rounded-full text-blue-600 ring-1 ring-blue-300 ring-inset"><Icon name="check" size={14} strokeWidth={2.4} /></span>{x}</li>)}
              </ul>
              <TileLink wide href={section('booking')} className="mt-8">{t('pricing.bookCall')}</TileLink>
            </div>
          </div>
          <CalculatorDialog open={open} onClose={() => setOpen(false)} />
        </div>
      )}
    </Section>
  );
}
