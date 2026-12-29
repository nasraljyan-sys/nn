'use client';

import { useTranslations } from 'next-intl';
import type { CampaignCard } from '@/lib/site/demo-campaign';
import { useApp } from '@/components/home/app';
import { Icon } from '@/components/home/icons';
import { PostedProvider } from '@/components/home/posted';
import { Marketplace, type MarketQuery } from './marketplace';

/** The page of all the campaigns, with the one player their clips open in. */
export function MarketPage({ campaigns, start }: { campaigns: readonly CampaignCard[]; start: Partial<MarketQuery> }) {
  const t = useTranslations('market');
  const { motion } = useApp();
  return (
    <PostedProvider clips={campaigns.flatMap((one) => one.clips)} original={null}>
      <div data-motion={motion}>
        <Marketplace campaigns={campaigns} start={start} />
        <p className="mt-8 flex items-start gap-2 text-label text-pretty text-muted"><Icon name="info" size={15} className="mt-0.5 shrink-0" />{t('notReal')}</p>
      </div>
    </PostedProvider>
  );
}
