import { getTranslations } from 'next-intl/server';
import type { ClipperOffer, ClipperView } from '@/lib/campaigns/offers';
import type { ClipperCampaign, ClipperStatus, ClipperTerms } from '@/lib/campaigns/types';
import { FreeText } from '@/components/campaigns/long-text';
import { Alert, type AlertTone } from '@/components/ui/alert';
import { noticeLinesOf } from './view';

const tones: Record<ClipperView, AlertTone> = {
  open: 'info',
  closed: 'wait',
  joined: 'ok',
  terms_changed: 'wait',
  left: 'info',
  removed: 'no',
  ended: 'info',
  suspended: 'no',
};

/** Where this clipper stands in this campaign, and what that leaves them to do. */
export async function StateNotice({
  campaign,
  view,
  offers,
  standing,
  versions,
  removalReason,
  now,
}: {
  campaign: ClipperCampaign;
  view: ClipperView;
  offers: readonly ClipperOffer[];
  standing: ClipperStatus;
  versions: ClipperTerms[];
  removalReason: string | null;
  now: Date;
}) {
  const t = await getTranslations('clipperCampaigns.page.state');
  const accepted = campaign.accepted_terms_version ?? 0;
  const said = view === 'suspended' && standing === 'banned' ? 'banned' : view;
  // Every version since the one accepted: somebody who missed two is told of both.
  const missed = view === 'terms_changed' ? versions.filter((version) => version.version > accepted && version.change_note?.trim()).sort((a, b) => a.version - b.version) : [];
  return (
    <Alert tone={view === 'joined' && campaign.status === 'paused' ? 'wait' : tones[view]}>
      <div className="flex min-w-0 flex-col gap-2 font-normal">
        <p className="text-body font-bold">{t(`${said}.title`)}</p>
        <p>
          {said === 'terms_changed' ? t('terms_changed.body', { version: campaign.current_terms_version ?? 0, accepted }) : t(`${said}.body`)}
          {noticeLinesOf(view, offers, campaign, now).map((line) => ` ${t(`line.${line}`)}`)}
        </p>
        {missed.map((version) => (
          <div key={version.version} className="flex min-w-0 flex-col">
            <p className="font-semibold">{t('changeNote', { version: version.version })}</p>
            <FreeText text={version.change_note ?? ''} />
          </div>
        ))}
        {view === 'removed' && removalReason?.trim() ? (
          <div className="flex min-w-0 flex-col">
            <p className="font-semibold">{t('reason')}</p>
            <FreeText text={removalReason} />
          </div>
        ) : null}
      </div>
    </Alert>
  );
}
