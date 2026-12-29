'use client';

import { useTranslations } from 'next-intl';
import { labelOfAll, type CampaignCard } from '@/lib/site/market';
import { Icon } from '@/components/home/icons';
import { cx } from '@/components/home/kit';

/** Under a list with demo campaigns: that their figures are invented, and that the creators in them are not our partners. */
export function NotReal({ campaigns, className = '' }: { campaigns: readonly CampaignCard[]; className?: string }) {
  const t = useTranslations('market');
  if (!campaigns.some((one) => one.kind === 'demo')) return null;
  return <p className={cx('flex items-start gap-2 text-label text-pretty text-muted', className)}><Icon name="info" size={15} className="mt-0.5 shrink-0" />{t(labelOfAll(campaigns) === 'demo' ? 'notReal' : 'someNotReal')}</p>;
}
