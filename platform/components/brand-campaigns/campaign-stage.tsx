import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { CampaignRow, CampaignStats } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Stage } from '@/components/ui/stage';
import type { NextStep } from './next-step';

/**
 * Where the campaign stands, what happens next and who does it. Once it has run, how many
 * clippers are in it: a count, never who they are.
 */
export async function CampaignStage({
  campaign,
  stats,
  next,
  action,
  locale,
}: {
  campaign: CampaignRow;
  stats: CampaignStats | null;
  next: NextStep;
  /** The one white button of the page, when there is something for the reader to do. */
  action?: ReactNode;
  locale: Locale;
}) {
  const t = await getTranslations('brandCampaigns.page');
  const tc = await getTranslations('campaigns');
  const { status, completion_reason: completion } = campaign;
  const over = status === 'completed' || status === 'settled' || status === 'cancelled';
  return (
    <Stage compact titleAs="h2" eyebrow={t('stage.eyebrow')} title={tc(`status.${status}`)}>
      {completion !== null && (status === 'completed' || status === 'settled') ? <p className="text-body font-semibold">{tc(`completion.${completion}`)}</p> : null}
      {campaign.starts_at !== null && campaign.ends_at !== null ? (
        <p className="text-body font-semibold">{t('stage.period', { start: formatDate(campaign.starts_at, locale), end: formatDate(campaign.ends_at, locale) })}</p>
      ) : null}
      {stats !== null ? <p className="text-body font-semibold">{t(over ? 'stage.clippersWere' : 'stage.clippers', { count: stats.clippers_count })}</p> : null}
      <p className="text-body max-w-[65ch] text-blue-on">{t(`next.${next}`)}</p>
      {action ? <div>{action}</div> : null}
    </Stage>
  );
}
