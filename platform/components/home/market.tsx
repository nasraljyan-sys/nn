'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { findCampaigns, type CampaignSort } from '@/lib/site/demo-campaign';
import { CampaignCard } from '@/components/campaigns/campaign-card';
import { useChosen } from '@/components/campaigns/chosen';
import { Earnings } from '@/components/campaigns/earnings';
import { SortBy } from '@/components/campaigns/marketplace';
import { useFlip } from '@/components/campaigns/use-flip';
import { phoneWide, Rail, Section, TileLink } from './base';
import { Icon } from './icons';

/** How many stand on the homepage. The rest are one press away, in the same order. */
const HERE = 6;

export function Market() {
  const t = useTranslations('market');
  const { campaigns } = useChosen();
  const [sort, setSort] = useState<CampaignSort>('featured');
  const shown = findCampaigns(campaigns, { text: '', field: null, platform: null, sort }).slice(0, HERE);
  const { list, before } = useFlip(shown.map((one) => one.id).join());
  return (
    <Section id="campaigns">
      {(h) => (
        <div className="shell">
          <header data-reveal className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 md:mb-10">
            <div className="grid max-w-[660px] gap-4"><h2 id={h} className="h-sec">{t('title')}</h2><p className="lead">{t('lead')}</p></div>
            <SortBy value={sort} onChange={(next) => { before(); setSort(next); }} className="max-sm:flex max-sm:w-full max-sm:*:flex-1 max-sm:*:px-2 [&>button]:min-h-10" />
          </header>
          <Rail
            list={list} until="sm" item="w-[86%]" label={t('title')} grid="sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 lg:gap-5"
            items={shown.map((one) => <CampaignCard key={one.id} campaign={one} />)}
          />
          <div className="mt-8 grid justify-items-center gap-4 md:mt-10">
            <TileLink href={sort === 'featured' ? '/campaigns' : `/campaigns?sort=${sort}`} className={phoneWide}>{t('allCampaigns', { count: campaigns.length })}</TileLink>
            <p className="flex max-w-[62ch] items-start gap-2 text-center text-label text-pretty text-muted"><Icon name="info" size={15} className="mt-0.5 shrink-0 max-sm:hidden" />{t('notReal')}</p>
          </div>
        </div>
      )}
    </Section>
  );
}

export function Calculator() {
  const t = useTranslations('market');
  const { campaigns, chosen, choose } = useChosen();
  return (
    <Section id="calculator" className="lg:py-20!">
      {(h) => (
        <div className="shell">
          <h2 id={h} data-reveal className="h-sec mb-6 md:mb-9">{t('calc.title')}</h2>
          <Earnings campaign={chosen} campaigns={campaigns} choose={choose} />
        </div>
      )}
    </Section>
  );
}
