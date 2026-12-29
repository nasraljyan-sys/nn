'use client';

import { useTranslations } from 'next-intl';
import { formatCount } from '@/lib/money';
import { labelOf, shortAmount, type OpenCard } from '@/lib/site/market';
import { A, TileLink } from '@/components/ui/tile';
import { useApp } from '@/components/home/app';
import { Icon } from '@/components/home/icons';
import { Earnings } from './earnings';
import { List, Part, ReviewSteps } from './page-parts';
import { BudgetLeft, Cover, Label, Platforms, Rate, SaveButton, useFieldName } from './parts';

/**
 * A campaign that clippers can join today, as anybody may read it: what it pays, what is left as a
 * share, and where to post. Whose content it is, its instructions and its caps are for the clippers
 * we have accepted (BR-8.3), and the page says so instead of leaving them out in silence.
 */
export function OpenCampaign({ campaign }: { campaign: OpenCard }) {
  const t = useTranslations('market');
  const { motion } = useApp();
  const field = useFieldName()(campaign);
  const counted = campaign.rate > 0;
  return (
    <div data-motion={motion}>
      <nav aria-label={t('page.path')} className="mb-4 flex items-center gap-1.5 text-small text-muted md:mb-5">
        <A href="/campaigns" className="inline-flex min-h-11 items-center font-semibold hover:text-blue-700">{t('page.campaigns')}</A>
        {field && <><Icon name="next" size={14} />{campaign.field ? <A href={`/campaigns?field=${campaign.field}`} className="inline-flex min-h-11 items-center font-semibold hover:text-blue-700">{field}</A> : <span className="font-semibold">{field}</span>}</>}
      </nav>
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] desk:grid-cols-[minmax(0,1fr)_400px] xl:gap-x-16">
        <div className="relative aspect-video overflow-hidden rounded-stage bg-ink"><Cover campaign={campaign} sizes="(width < 64rem) 100vw, 880px" eager className="absolute inset-0 size-full" /></div>

        <aside className="lg:row-span-2">
          <div className="grid gap-5 rounded-stage p-4 ring-1 ring-line md:p-6 lg:sticky lg:top-[calc(var(--bar)+92px)]">
            <div className="flex items-center justify-between gap-3"><Label what={labelOf(campaign)} className="bg-blue-100 text-blue-700" /><SaveButton campaign={campaign} withText className="-my-2 -me-2 px-3" /></div>
            <h1 className="font-display text-[clamp(28px,2.6vw,38px)] leading-[1.18] font-extrabold text-balance [overflow-wrap:anywhere]">{campaign.title}</h1>
            <div className="rounded-card bg-blue-600 p-4 text-surface md:p-5"><Rate campaign={campaign} size="text-[54px]" unit="text-blue-on" /></div>
            <BudgetLeft campaign={campaign} />
            {campaign.minViews > 0 && <p className="text-small text-muted">{t('fromViews', { views: formatCount(campaign.minViews) })}</p>}
            <Platforms list={campaign.platforms} names />
            <div className="grid gap-2.5 border-t border-line-soft pt-5"><TileLink href="/join/clipper" wide>{t('register')}</TileLink><TileLink href={`/clipper/campaigns/${campaign.id}`} v="outline" wide>{t('page.mine')}</TileLink></div>
          </div>
        </aside>

        <div className="grid min-w-0 content-start gap-12 md:gap-16">
          {counted
            ? <Part title={t('page.reward')} lead={t(campaign.fixed > 0 ? 'page.rewardLeadBoth' : 'page.rewardLeadOpen', { rate: shortAmount(campaign.rate), amount: shortAmount(campaign.fixed) })}><Earnings campaign={campaign} start={50_000} /></Part>
            : <Part title={t('page.reward')} lead={t('page.rewardFixed', { amount: shortAmount(campaign.fixed) })} />}
          <Part title={t('page.review')}><ReviewSteps /></Part>
          <Part title={t('page.afterTitle')} lead={t('page.afterLead')}><List items={([1, 2, 3, 4] as const).map((n) => t(`page.after${n}`))} /></Part>
        </div>
      </div>

      {/* The way in stays under the thumb. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden print:hidden">
        <Rate campaign={campaign} size="text-[28px]" className="text-blue-700" short />
        <TileLink href="/join/clipper" s="md" className="shrink-0">{t('register')}</TileLink>
      </div>
    </div>
  );
}
