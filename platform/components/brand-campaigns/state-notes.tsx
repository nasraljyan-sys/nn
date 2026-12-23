import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { CampaignRow, TimelineEntry } from '@/lib/campaigns/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { FreeText } from '@/components/campaigns/long-text';
import { Card } from '@/components/ui/card';

function Note({ title, text, foot }: { title: string; text: string | null; foot?: ReactNode }) {
  return (
    <Card title={title}>
      {text?.trim() ? (
        <blockquote className="text-body border-s-2 border-line ps-3">
          <FreeText text={text} />
        </blockquote>
      ) : null}
      {foot ? <p className="text-small text-muted">{foot}</p> : null}
    </Card>
  );
}

/**
 * What somebody wrote about the campaign's present state: the agency's note on a returned
 * request, why it was paused or cancelled, and the client's own request to pause while it
 * waits for an answer. Nothing when there is nothing to read.
 */
export async function StateNotes({ campaign, returned, locale }: { campaign: CampaignRow; /** Who returned the request and when. Null when it cannot be told. */ returned: TimelineEntry | null; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.page.notes');
  const { status, status_reason: reason, pause_requested_at: asked, pause_request_note: note } = campaign;
  if (asked !== null) return <Note title={t('pauseRequest')} text={note} foot={t('pauseRequestAt', { date: formatDateTime(asked, locale) })} />;
  if (!reason?.trim()) return null;
  if (status === 'paused') return <Note title={t('paused')} text={reason} />;
  if (status === 'cancelled') return <Note title={t('cancelled')} text={reason} />;
  if (status !== 'draft') return null;
  const date = returned === null ? '' : formatDateTime(returned.at, locale);
  const foot =
    returned === null
      ? undefined
      : returned.actor_name === null
        ? t('returnedAt', { date })
        : t.rich('returnedBy', { person: returned.actor_name, date, name: (chunks) => <bdi>{chunks}</bdi> });
  return <Note title={t('returned')} text={reason} foot={foot} />;
}
