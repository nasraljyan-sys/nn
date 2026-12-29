'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { formatCount } from '@/lib/money';
import { labelOf, nameOf, rewardEstimate, shortAmount, viewsLeft, type CampaignCard } from '@/lib/site/market';
import { stepOf, viewMarks, viewsAt, viewSteps } from '@/lib/site/view-scale';
import { TileLink } from '@/components/ui/tile';
import { useApp } from '@/components/home/app';
import { Sum } from '@/components/home/base';
import { css } from '@/components/home/css';
import { cx } from '@/components/home/kit';
import { Avatar, Counting, Label } from './parts';

/**
 * «كم ممكن تكسب من مشاهداتك؟»: a campaign that pays for views, a number of approved ones, and what they
 * come to. With `campaigns` it is picked here; on a campaign's own page it is that one.
 */
export function Earnings({ campaign, campaigns, choose, start = 100_000 }: { campaign: CampaignCard; campaigns?: readonly CampaignCard[]; choose?: (id: string) => void; start?: number }) {
  const t = useTranslations('market');
  const { dir } = useApp();
  const id = useId();
  const [step, setStep] = useState(() => stepOf(start));
  const views = viewsAt(step);
  const { reward, capped, below, sum } = rewardEstimate(views, campaign);
  const passed = (step / viewSteps) * 100;
  const label = <Label what={labelOf(campaign)} className="bg-blue-100 text-blue-700" />;
  const rate = (
    <p className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-control bg-line-soft px-3.5 py-2.5"><span className="text-[15px] font-semibold [overflow-wrap:anywhere]">{campaign.title}</span><span className="text-small whitespace-nowrap"><span className="fig text-[18px] text-blue-700">{shortAmount(campaign.rate)}</span> {t('sar')} <span className="text-muted">{t('per1000')}</span></span></p>
  );
  return (
    <div className="grid overflow-hidden rounded-stage ring-1 ring-line lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="grid min-w-0 content-between gap-7 bg-surface p-4 md:p-7">
        {campaigns && choose && campaigns.length > 1 ? (
          <fieldset className="min-w-0">
            <legend className="mb-3 flex w-full items-center justify-between gap-3 text-[15px] font-semibold">{t('calc.campaign')}{label}</legend>
            <div className="no-scrollbar relative -mx-4 flex snap-x gap-2 overflow-x-auto px-4 py-1 md:-mx-7 md:px-7 lg:mx-0 lg:grid lg:grid-cols-9 lg:gap-1.5 lg:overflow-visible lg:px-0">
              {campaigns.map((one) => (
                <label key={one.id} className="group/pick grid w-19 shrink-0 cursor-pointer snap-start justify-items-center gap-1.5 text-center lg:w-auto">
                  <input type="radio" name={id} value={one.id} checked={one.id === campaign.id} onChange={() => choose(one.id)} className="peer sr-only" />
                  <Avatar campaign={one} size={56} className="size-14 ring-2 ring-line ring-offset-2 ring-offset-surface transition-shadow group-hover/pick:ring-blue-300 peer-checked:ring-3 peer-checked:ring-blue-600! peer-focus-visible:outline-3 peer-focus-visible:outline-offset-6 peer-focus-visible:outline-focus" />
                  <bdi className="line-clamp-2 text-micro leading-tight text-muted peer-checked:font-semibold peer-checked:text-ink">{nameOf(one)}</bdi>
                </label>
              ))}
            </div>
            {rate}
          </fieldset>
        ) : <div className={campaigns ? undefined : '-mt-4'}>{campaigns && label}{rate}</div>}
        <div>
          <div className="flex items-baseline justify-between gap-3"><label htmlFor={`${id}-views`} className="text-[15px] font-semibold">{t('calc.views')}</label><output htmlFor={`${id}-views`} className="fig text-[26px] md:text-[30px]">{formatCount(views)}</output></div>
          <input id={`${id}-views`} type="range" className="slider mt-1" min={0} max={viewSteps} step={1} value={step} aria-valuetext={t('calc.viewsNow', { views: formatCount(views) })} onChange={(event) => setStep(Number(event.target.value))} ref={css({ '--track': `linear-gradient(to ${dir === 'rtl' ? 'left' : 'right'}, var(--color-blue-600) ${passed}%, var(--color-line) 0)` })} />
          <div role="group" aria-label={t('calc.presets')} className="mt-2 grid grid-cols-[5fr_5fr_6fr_6fr_7.5fr] gap-1.5 md:gap-2">
            {viewMarks.slice(1).map((mark) => (
              <button key={mark} type="button" aria-pressed={views === mark} onClick={() => setStep(stepOf(mark))} className={cx('fig min-h-11 rounded-control px-0.5 text-[clamp(12.5px,3.5vw,14px)] font-bold! transition-colors md:text-[15px]', views === mark ? 'bg-ink text-surface' : 'bg-line-soft text-ink hover:bg-blue-100 hover:text-blue-700')}>{formatCount(mark)}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid min-w-0 content-between gap-6 bg-blue-600 p-4 text-surface md:p-7">
        <div aria-live="polite" aria-atomic="true">
          <p className="text-[15px] font-semibold text-blue-on">{t('calc.reward')}</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2"><Counting value={reward} format={shortAmount} className="text-[clamp(52px,6vw,84px)] leading-none! font-black!" /><span className="text-[22px] font-semibold text-blue-on">{t('sar')}</span></p>
          {sum && <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[16px] text-blue-on"><Sum>{sum}</Sum></p>}
          {campaign.kind === 'demo' && capped && <p className="mt-3 rounded-control bg-surface/14 px-3 py-2 text-small font-semibold">{t('calc.capped', { amount: shortAmount(campaign.remaining), views: formatCount(viewsLeft(campaign)) })}</p>}
          {campaign.kind !== 'demo' && below && <p className="mt-3 rounded-control bg-surface/14 px-3 py-2 text-small font-semibold">{t('calc.below', { views: formatCount(campaign.minViews) })}</p>}
        </div>
        <div className="grid gap-4">
          <TileLink href="/join/clipper" wide v="dark" className="bg-surface! text-ink! hover:bg-blue-100! [&>span:first-child]:bg-blue-600 [&>span:first-child]:text-surface">{t('register')}</TileLink>
          <ul className="grid gap-1.5 border-t border-surface/25 pt-4 text-label text-blue-on"><li>{t('calc.net')}</li><li>{t(campaign.kind === 'open' ? 'calc.estimateOpen' : 'calc.estimate')}</li></ul>
        </div>
      </div>
    </div>
  );
}
