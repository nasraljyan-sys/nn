'use client';

import { useTranslations } from 'next-intl';
import type { CampaignCard } from '@/lib/site/market';
import { TileLink } from '@/components/ui/tile';
import { useApp } from '@/components/home/app';
import { Icon } from '@/components/home/icons';
import { PostedProvider } from '@/components/home/posted';
import { Marketplace, type MarketQuery } from './marketplace';
import { NotReal } from './not-real';

/** The page of all the campaigns, with the one player their clips open in. */
export function MarketPage({ campaigns, start }: { campaigns: readonly CampaignCard[]; start: Partial<MarketQuery> }) {
  const { motion } = useApp();
  if (campaigns.length === 0) return <NothingOpen />;
  return (
    <PostedProvider clips={campaigns.flatMap((one) => (one.kind === 'demo' ? one.clips : []))} original={null}>
      <div data-motion={motion}>
        <Marketplace campaigns={campaigns} start={start} />
        <NotReal campaigns={campaigns} className="mt-8" />
      </div>
    </PostedProvider>
  );
}

function NothingOpen() {
  const t = useTranslations('market');
  return (
    <div className="grid justify-items-center gap-3 rounded-stage bg-line-soft px-5 py-16 text-center md:py-24">
      <Icon name="search" size={28} className="text-blue-600" />
      <h2 className="h-item">{t('nothingOpen')}</h2>
      <p className="max-w-[48ch] text-[15px] text-pretty text-muted">{t('nothingOpenHow')}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-3"><TileLink href="/join/clipper">{t('register')}</TileLink><TileLink href="/join/advertiser" v="outline">{t('launch')}</TileLink></div>
    </div>
  );
}
