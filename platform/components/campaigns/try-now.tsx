'use client';

import { useTranslations } from 'next-intl';
import { percentLeft, shortAmount, type CampaignCard } from '@/lib/site/demo-campaign';
import { A } from '@/components/ui/tile';
import { ChosenCampaign, useChosen } from './chosen';
import { Earnings } from './earnings';
import { Cover } from './parts';

/* The demo campaigns where they stand beside a page's own words: a short list on its blue panel, and the calculator. */

/** Each row opens its campaign. */
export function CampaignRows({ campaigns }: { campaigns: readonly CampaignCard[] }) {
  const t = useTranslations('market');
  return (
    <ul className="grid gap-2.5">
      {campaigns.map((one) => (
        <li key={one.id}>
          <A href={`/campaigns/${one.slug}`} className="group grid grid-cols-[104px_1fr_auto] items-center gap-3 rounded-card bg-blue-700 p-2 transition-colors hover:bg-surface hover:text-ink md:grid-cols-[124px_1fr_auto] md:gap-4">
            <span className="relative aspect-[16/10] overflow-hidden rounded-[9px] bg-ink"><Cover campaign={one} sizes="124px" className="absolute inset-0 size-full" /></span>
            <span className="grid min-w-0 gap-0.5"><bdi className="truncate text-[15px] font-semibold md:text-[17px]">{one.creator}</bdi><span className="text-label leading-snug text-blue-on group-hover:text-muted">{t('leftShort', { percent: percentLeft(one) })}</span></span>
            <span className="grid justify-items-end pe-2 md:pe-3"><span className="fig text-[26px] leading-none! md:text-[30px]">{shortAmount(one.rate)}</span><span className="text-micro text-blue-on group-hover:text-muted">{t('sarPer1000')}</span></span>
          </A>
        </li>
      ))}
    </ul>
  );
}

/** The calculator with all the campaigns to choose from. */
export function EarningsOfAll({ campaigns }: { campaigns: readonly CampaignCard[] }) {
  return <ChosenCampaign campaigns={campaigns}><Chosen /></ChosenCampaign>;
}
function Chosen() {
  const { campaigns, chosen, choose } = useChosen();
  return <Earnings campaign={chosen} campaigns={campaigns} choose={choose} />;
}
