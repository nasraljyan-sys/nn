import { getTranslations } from 'next-intl/server';
import type { AgencyClipDetail } from '@/lib/clips/types';
import type { Locale } from '@/lib/i18n/routing';
import { OpinionChip } from '@/components/clips/status-chips';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { Card } from '@/components/ui/card';

/** What the client said of the clip as it stands now, when the campaign asks for its opinion (BR-3.7). */
export async function ClientOpinion({ detail, locale }: { detail: AgencyClipDetail; locale: Locale }) {
  const t = await getTranslations('adminReview.clip.opinion');
  // An opinion on an earlier round is history; the list of decisions has it.
  const latest = detail.opinion === null ? undefined : detail.rounds.findLast((round) => round.side === 'brand');
  return (
    <Card title={t('title')} lead={t('lead')}>
      <div>
        <OpinionChip opinion={detail.opinion} />
      </div>
      {latest ? (
        <div className="text-body flex flex-col gap-1">
          {latest.reason_label_ar !== null ? (
            <p className="font-semibold">
              <LocalText ar={latest.reason_label_ar} en={latest.reason_label_en} locale={locale} />
            </p>
          ) : null}
          {latest.note?.trim() ? <FreeText text={latest.note} /> : null}
          {latest.by_name !== null ? (
            <p className="text-label text-muted">
              <bdi>{latest.by_name}</bdi>
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
