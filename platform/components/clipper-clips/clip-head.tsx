import { getTranslations } from 'next-intl/server';
import type { ClipperClipView } from '@/lib/clips/offers';
import type { ClipperClipDetail } from '@/lib/clips/types';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipResults } from '@/lib/results/narrow';
import { Arithmetic } from '@/components/clipper-campaigns/arithmetic';
import { explained, type ExampleTerms } from '@/components/clipper-campaigns/reward-example';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { ClipLink } from '@/components/clips/clip-link';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { WaitedSince } from '@/components/clips/time-left';
import { ClipViews } from '@/components/results/figures';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { DeadlineChip } from './deadline-chip';

/** What the clip earned so far, and where that money stands; a part that is nothing is left out. */
async function Earned({ results, terms, locale }: { results: ClipResults; terms: ExampleTerms | null; locale: Locale }) {
  const t = await getTranslations('results.clip');
  const { reward, figure } = results;
  const parts = (['held', 'released', 'reserved', 'reversed', 'unrecovered', 'uncovered'] as const).filter((name) => reward[name] > 0);
  const example = figure ? explained(reward.held + reward.released, figure.views, terms) : null;
  return (
    <div className="flex min-w-0 flex-col justify-center gap-4">
      {figure === null ? <p className="text-small text-muted">{t('none')}</p> : <ClipViews figure={figure} locale={locale} size="lg" />}
      {parts.length > 0 ? (
        <dl className="flex min-w-0 flex-col gap-3 border-t border-line-soft pt-4">
          {parts.map((name, index) => (
            <div key={name} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-label text-muted">{t(name)}</dt>
              <dd>
                <Amount halalas={reward[name]} simulated={reward.is_simulated} size={index === 0 ? 'stat' : 'inherit'} locale={locale} />
              </dd>
            </div>
          ))}
          {example && terms ? (
            <div>
              <dt className="sr-only">{t('sum')}</dt>
              <dd>
                <Arithmetic example={example} terms={terms} />
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {results.window_ends_at !== null && results.readings.length + parts.length > 0 ? (
        <p className="text-micro text-muted">
          {t(results.window_open ? 'windowOpen' : 'windowOver')} <time dateTime={results.window_ends_at}>{formatDateTime(results.window_ends_at, locale)}</time>
        </p>
      ) : null}
    </div>
  );
}

/**
 * The head of one clip for the clipper who sent it: what it is, where it stands in their own
 * words and what they can do about it, and beside that what it brought.
 */
export async function ClipHead({ detail, view, results, earned, terms, locale }: { detail: ClipperClipDetail; view: ClipperClipView; results: ClipResults; /** Whether there is anything to count yet. */ earned: boolean; terms: ExampleTerms | null; locale: Locale }) {
  const t = await getTranslations('clipperClips.page');
  const ta = await getTranslations('appeals.mine');
  const tp = await getTranslations('platforms');
  const { clip, campaign, rounds } = detail;
  const last = rounds.at(-1);
  return (
    <header className={`${surfaceClass} grid min-w-0 ${earned ? 'desk:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]' : ''}`}>
      <div className="flex min-w-0 gap-4 p-4 md:gap-6 md:p-6">
        <div className="shrink-0 max-md:hidden">
          <ClipThumb label={tp(clip.platform)} size="xl" platform={clip.platform} seed={clip.url} />
        </div>
        <div className="shrink-0 md:hidden">
          <ClipThumb label={tp(clip.platform)} size="lg" platform={clip.platform} seed={clip.url} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <Link href={`/clipper/campaigns/${campaign.id}`} className="text-small -my-3 max-w-full py-3 font-semibold text-blue-700 underline-offset-4 [overflow-wrap:anywhere] hover:underline">
            <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
          </Link>
          <h1 className="t-h2">{t('title', { platform: tp(clip.platform) })}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <ClipStatusChip status={clip.status} />
            {view === 'fix' && clip.fix_deadline !== null ? <DeadlineChip until={clip.fix_deadline} locale={locale} /> : null}
            {clip.is_demo ? <DemoChip /> : null}
          </div>
          <p className="text-body mt-1 max-w-[56ch] text-muted">
            {view === 'rejected' && last && last.reason_label_ar !== null ? (
              <strong className="mb-1 block text-ink">
                {t(`stage.${view}.title`)}: <LocalText ar={last.reason_label_ar} en={last.reason_label_en} locale={locale} />
              </strong>
            ) : (
              <strong className="text-ink">{t(`stage.${view}.title`)}.</strong>
            )}{' '}
            {t(`stage.${view}.body`)} {view === 'waiting' ? <WaitedSince since={clip.resubmitted_at ?? clip.submitted_at} locale={locale} /> : null}
          </p>
          <div className="mt-auto flex max-w-full flex-wrap items-center gap-x-5 gap-y-1 pt-1">
            {results.can_appeal ? (
              <a href="#appeal" className={buttonClass()}>
                {ta('toAppeal')}
              </a>
            ) : null}
            <ClipLink url={clip.url} platform={clip.platform} />
          </div>
        </div>
      </div>
      {earned ? <div className="flex min-w-0 flex-col border-t border-line p-4 md:p-6 desk:border-s desk:border-t-0"><Earned results={results} terms={terms} locale={locale} /></div> : null}
    </header>
  );
}
