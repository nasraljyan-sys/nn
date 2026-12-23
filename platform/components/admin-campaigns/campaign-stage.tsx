import { getTranslations } from 'next-intl/server';
import type { CampaignRow } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { FreeText } from '@/components/campaigns/long-text';
import { Stage } from '@/components/ui/stage';
import type { NextStep } from './next-step';

/** Where the campaign stands, why when somebody had to say why, and what the agency does next. */
export async function CampaignStage({ campaign, next, locale }: { campaign: CampaignRow; next: NextStep; locale: Locale }) {
  const t = await getTranslations('adminCampaigns.page');
  const tc = await getTranslations('campaigns');
  const { status, status_reason: reason, completion_reason: completion } = campaign;
  // `status_reason` belongs to the last change of state only: on a draft it is the note it was returned with.
  const reasonLabel = reason?.trim() ? (status === 'draft' ? 'returned' : status === 'paused' || status === 'cancelled' ? status : null) : null;
  return (
    <Stage compact titleAs="h2" eyebrow={t('stage.eyebrow')} title={tc(`status.${status}`)}>
      {completion !== null && (status === 'completed' || status === 'settled') ? <p className="text-body font-semibold">{tc(`completion.${completion}`)}</p> : null}
      {campaign.starts_at !== null && campaign.ends_at !== null ? (
        <p className="text-body font-semibold">{t('stage.period', { start: formatDate(campaign.starts_at, locale), end: formatDate(campaign.ends_at, locale) })}</p>
      ) : null}
      {reason !== null && reasonLabel !== null ? (
        <div className="text-body flex flex-col gap-1">
          <p className="text-small font-semibold text-blue-on">{t(`stage.${reasonLabel}`)}</p>
          <FreeText text={reason} />
        </div>
      ) : null}
      <p className="text-body max-w-[65ch] text-blue-on">{t(`next.${next}`)}</p>
    </Stage>
  );
}
