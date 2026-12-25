import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import type { MyClip } from '@/lib/clips/types';
import type { ClipFigure } from '@/lib/results/narrow';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { outside } from '@/components/clips/clip-link';
import { Handle } from '@/components/clips/handle';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { TimeLeft } from '@/components/clips/time-left';
import { ClipViews } from '@/components/results/figures';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { Icon } from '@/components/ui/icon';
import { httpUrl } from '@/lib/validation/site';

/** The columns a list of clips stands on from 1200px: the clip, its state, its views, what it earned, and one more control. */
const columns = 'desk:grid-cols-[auto_minmax(0,1fr)_124px_minmax(0,1.4fr)_148px_44px] desk:gap-x-4';

/** The names of those columns, for the eye: each value says what it is, so a screen reader is spared them. */
export async function ClipColumnNames() {
  const t = await getTranslations('clipperClips.line');
  return (
    <div aria-hidden="true" className={`text-label grid items-center border-b border-line px-5 py-2.5 text-muted max-desk:hidden ${columns}`}>
      <span className="w-11" />
      <span className="-ms-15">{t('clip')}</span>
      <span>{t('state')}</span>
      <span>{t('views')}</span>
      <span>{t('reward')}</span>
    </div>
  );
}

/**
 * One of the clipper's own clips on one line. On phones the state and the reward stand under
 * the name; from 1200px each has its column. `end` replaces the way to the platform at the
 * end of the line, where the line opens to show it in full.
 */
export async function ClipLine({ clip, result, end, size = 'sm', locale }: { clip: MyClip; result?: ClipFigure; end?: ReactNode; size?: 'sm' | 'md'; locale: Locale }) {
  const t = await getTranslations('clipperClips.line');
  const tc = await getTranslations('clips');
  const tl = await getTranslations('clipParts.link');
  const tp = await getTranslations('platforms');
  // While it waits for a decision, or for its first reading, each column says when it fills; a clip that is over has nothing to wait for.
  const coming = clip.status === 'submitted' || clip.status === 'in_review' || clip.status === 'approved';
  return (
    <div className={`grid min-w-0 grid-cols-[auto_minmax(0,1fr)_44px] items-start gap-x-3 gap-y-2 py-3 desk:items-center desk:py-2.5 ${columns}`}>
      <div className="row-span-2 desk:row-span-1">
        <ClipThumb label={tp(clip.platform)} size={size} platform={clip.platform} seed={clip.url} />
      </div>
      <div className="flex min-w-0 flex-col">
        <Link href={`/clipper/clips/${clip.clip_id}`} className="text-body -my-2.5 w-fit max-w-full py-2.5 font-semibold underline-offset-4 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline">
          <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
        </Link>
        <p className="text-label flex flex-wrap gap-x-3 text-muted">
          <Handle handle={clip.handle} />
          <span>{t('on', { date: formatDate(clip.submitted_at, locale) })}</span>
        </p>
      </div>
      <div className="col-span-2 col-start-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 desk:contents">
        <div>
          <ClipStatusChip status={clip.status} />
        </div>
        <div className="min-w-0 max-md:order-3 max-md:basis-full">
          {result?.figure ? (
            <ClipViews figure={result.figure} locale={locale} />
          ) : clip.status === 'needs_changes' && clip.fix_deadline ? (
            <p className="text-label font-semibold text-wait-fg">
              <TimeLeft until={clip.fix_deadline} locale={locale} />
            </p>
          ) : coming ? (
            <p className="text-label text-muted">{t('noViews')}</p>
          ) : (
            <Dash label={t('noneYet')} />
          )}
        </div>
        <div className="text-small min-w-0">
          {result?.earned ? (
            <Amount halalas={result.earned} simulated={result.is_simulated} locale={locale} />
          ) : coming ? (
            <span className="text-label text-muted max-desk:hidden">{t(clip.status === 'approved' ? 'afterReading' : 'afterApproval')}</span>
          ) : (
            <Dash label={t('noReward')} />
          )}
        </div>
      </div>
      <div className="col-start-3 row-start-1 desk:col-start-auto desk:row-start-auto">
        {end ??
          (httpUrl.safeParse(clip.url).success ? (
            <a href={clip.url} {...outside} title={tc('openOn', { platform: tp(clip.platform) })} className="inline-flex size-11 items-center justify-center rounded-control text-muted hover:bg-line-soft hover:text-ink">
              <Icon name="external" className="size-[18px]" />
              <span className="sr-only">
                {tc('openOn', { platform: tp(clip.platform) })} ({tl('newTab')})
              </span>
            </a>
          ) : null)}
      </div>
    </div>
  );
}

/** Nothing to show in this column yet: a dash to the eye on wide screens, a sentence to a screen reader, nothing on phones. */
function Dash({ label }: { label: string }) {
  return (
    <span className="text-muted max-desk:hidden">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
