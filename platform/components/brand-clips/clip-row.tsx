import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { BrandMembership } from '@/lib/auth/context';
import { clientOpinionAction } from '@/lib/clips/actions';
import { brandClipOffers, reasonsFor } from '@/lib/clips/offers';
import { opinionTone } from '@/lib/clips/tones';
import type { BrandClip, ReasonCode } from '@/lib/clips/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipFigure } from '@/lib/results/narrow';
import { CommandButton } from '@/components/campaigns/command-button';
import { LocalText } from '@/components/campaigns/long-text';
import { ClipLink } from '@/components/clips/clip-link';
import { DecisionDialog } from '@/components/clips/decision-dialog';
import { Handle } from '@/components/clips/handle';
import { reasonOptions } from '@/components/clips/reason-options';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { ClipViews } from '@/components/results/figures';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { StatusChip } from '@/components/ui/status-chip';

interface Shown {
  clip: BrandClip;
  /** Off where the page is about one campaign. */
  named?: boolean;
  brand: Pick<BrandMembership, 'roles' | 'permissions'>;
  codes: ReasonCode[];
  locale: Locale;
}

/** The two opinions, while one may still be given (BR-3.7). Null for everybody else. */
async function Opinions({ clip, brand, codes, locale }: Omit<Shown, 'named'>) {
  if (brandClipOffers(clip, brand).length === 0) return null;
  const t = await getTranslations('brandClips.list');
  const tp = await getTranslations('campaignParts');
  return (
    <div className="flex flex-wrap items-start gap-2 *:grow">
      <CommandButton
        action={clientOpinionAction}
        hidden={{ clip_id: clip.clip_id, decision: 'approve' }}
        label={t('accept')}
        pending={t('sending')}
        variant="secondary"
        wide
        confirm={{ question: t('acceptAsk'), yes: t('accept'), no: tp('goBack') }}
      />
      <DecisionDialog
        trigger={t('reject')}
        tone="danger"
        title={t('rejectTitle')}
        body={<p>{t('rejectBody')}</p>}
        reasons={reasonOptions(reasonsFor('reject', 'brand', codes), locale)}
        reasonLabel={t('reason')}
        reasonPlaceholder={t('reasonChoose')}
        noteLabel={t('note')}
        noteHint={t('noteHint')}
        confirm={t('rejectYes')}
        pending={t('sending')}
        cancel={tp('goBack')}
        action={clientOpinionAction}
        hidden={{ clip_id: clip.clip_id, decision: 'reject' }}
      />
    </div>
  );
}

async function Origin({ clip, named = true, locale }: Pick<Shown, 'clip' | 'named' | 'locale'>) {
  const t = await getTranslations('brandClips.list');
  return (
    <>
      <p className="text-body leading-snug font-semibold">
        <Handle handle={clip.handle} />
      </p>
      {/* A name and a date, with a dot between them while they share a line: the dot stands in a strip that is cut off where a line begins. */}
      <p className="text-label overflow-x-clip text-muted">
        <span className="-ms-4 flex flex-wrap">
          {named ? (
            <span className="ps-4 [overflow-wrap:anywhere] max-md:basis-full">
              <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
            </span>
          ) : null}
          <span className={`relative ps-4 whitespace-nowrap ${named ? "before:absolute before:start-1.5 before:content-['·']" : ''}`}>
            {t('submittedOn', { date: formatDate(clip.submitted_at, locale) })}
          </span>
        </span>
      </p>
    </>
  );
}

/** A clip that waits for the reader's opinion: large enough to act on, with the two answers under it. */
export async function AwaitingClip({ clip, named, brand, codes, locale }: Shown) {
  const t = await getTranslations('platforms');
  return (
    <li className="flex min-w-0 items-start gap-3.5">
      <ClipThumb size="xl" label={t(clip.platform)} platform={clip.platform} seed={clip.url} />
      <div className="flex min-h-[170px] min-w-0 flex-1 flex-col gap-0.5">
        <Origin clip={clip} named={named} locale={locale} />
        <ClipLink url={clip.url} platform={clip.platform} />
        <div className="mt-auto pt-2">
          <Opinions clip={clip} brand={brand} codes={codes} locale={locale} />
        </div>
      </div>
    </li>
  );
}

/** One clip as the client reads it: where it was published, what the agency decided and why, the client's own opinion, and its approved views. */
export async function BrandClipRow({ clip, result, named, brand, codes, locale }: Shown & { result?: ClipFigure }) {
  const t = await getTranslations('brandClips.list');
  const tp = await getTranslations('platforms');
  const reason = clip.status === 'rejected' ? codes.find(({ code }) => code === clip.reason_code) : undefined;
  const opinion = clip.opinion ?? 'none';
  const opinions: ReactNode = brandClipOffers(clip, brand).length > 0 ? <Opinions clip={clip} brand={brand} codes={codes} locale={locale} /> : null;
  return (
    <li className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-2.5 border-b border-line-soft py-3.5 last:border-0 md:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,1fr)] md:items-center desk:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
      <ClipThumb label={tp(clip.platform)} platform={clip.platform} seed={clip.url} />
      <div className="flex min-w-0 flex-col">
        <Origin clip={clip} named={named} locale={locale} />
        <ClipLink url={clip.url} platform={clip.platform} />
      </div>
      <div className="col-start-2 flex min-w-0 flex-col items-start gap-2 md:col-start-auto desk:contents">
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <span className="flex flex-wrap items-center gap-1.5">
            <ClipStatusChip status={clip.status} />
            {clip.client_can_review ? <StatusChip tone={opinionTone[opinion]}>{t(`opinion.${opinion}`)}</StatusChip> : null}
          </span>
          {reason ? (
            <span className="text-label text-muted">
              <LocalText ar={reason.label_ar} en={reason.label_en} locale={locale} />
            </span>
          ) : null}
        </div>
        {result?.figure || clip.status === 'approved' ? <ClipViews figure={result?.figure ?? null} locale={locale} /> : <span aria-hidden="true" className="max-desk:hidden" />}
      </div>
      {opinions ? <div className="col-start-2 -col-end-1 md:max-w-sm">{opinions}</div> : null}
    </li>
  );
}
