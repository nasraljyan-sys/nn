import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { ClipCounts } from '@/lib/clips/types';
import type { Report } from '@/lib/finance/narrow';
import { formatDate, formatDateTime, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { Performance, TotalFigure } from '@/lib/results/narrow';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { ClipLink } from '@/components/clips/clip-link';
import { Handle } from '@/components/clips/handle';
import { ClipBoard } from './clip-board';
import { ClipViews, KeyViews } from './figures';

/**
 * How a client's clips did: the approved views in total and by platform, and the most viewed
 * clips as columns (components/results/clip-board.tsx). `rows` are the clips of one campaign's
 * report, which also know the day a clip was submitted and what was spent on it.
 */
export async function PerformanceBoard({
  performance,
  counts,
  rows = [],
  allHref,
  named,
  headingLevel,
  locale,
}: {
  performance: Performance;
  counts: ClipCounts | null;
  rows?: Report['rows'];
  allHref: string;
  /** Says which campaign each clip belongs to, where they are of several. */
  named: boolean;
  headingLevel?: 2 | 3;
  locale: Locale;
}) {
  const t = await getTranslations('results.board');
  const tp = await getTranslations('results.performance');
  const tr = await getTranslations('results');
  const ts = await getTranslations('rewards');
  const tn = await getTranslations('platforms');
  const { views, platforms, top } = performance;
  const sourceOf = (source: NonNullable<TotalFigure['source']>) => (source === 'mixed' ? tr('source.mixed') : ts(`source.${source}`));
  const read = platforms.flatMap(({ platform, figure }) =>
    figure.source === null || figure.latest_at === null
      ? []
      : [{ platform, name: tn(platform), views: figure.views, clips: figure.clips, share: figure.views, note: `${sourceOf(figure.source)} · ${tr('views.latest', { when: formatDateTime(figure.latest_at, locale) })}` }],
  );
  const accepted: ReactNode = counts === null || counts.total === 0 ? null : t('accepted', { approved: formatCount(counts.approved), total: formatCount(counts.total) });
  if (top.length === 0) {
    return (
      <div className="flex min-w-0 flex-col gap-1.5 rounded-card bg-surface p-4 ring-1 ring-line md:p-5">
        <p className="text-body font-semibold">{t('title')}</p>
        <p className="text-small max-w-[70ch] text-muted">{tp('none')}</p>
        {accepted ? <p className="text-small text-muted">{accepted}</p> : null}
      </div>
    );
  }
  return (
    <ClipBoard
      total={<KeyViews total={views} label={read.length > 1 ? t('all') : read[0]?.name} locale={locale} />}
      totals={{ views: views.views, clips: views.clips }}
      platforms={read.map((row) => {
        const share = views.views === 0 ? 0 : Math.round((row.views / views.views) * 100);
        return { ...row, share, shareText: formatPercent(share, locale) };
      })}
      accepted={accepted}
      allHref={allHref}
      headingLevel={headingLevel}
      clips={top.map((clip) => {
        const row = rows.find(({ clip_id }) => clip_id === clip.clip_id);
        return {
          id: clip.clip_id,
          platform: clip.platform,
          platformName: tn(clip.platform),
          handle: clip.handle,
          seed: clip.url,
          views: clip.figure.views,
          reading: `${ts(`source.${clip.figure.source}`)} · ${ts('views.readAt', { when: formatDateTime(clip.figure.captured_at, locale) })}`,
          detail: (
            <>
              <div className="flex min-w-0 flex-col">
                <p className="text-small font-semibold">
                  <Handle handle={clip.handle} />
                </p>
                {named ? (
                  <p className="text-label text-muted">
                    <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
                  </p>
                ) : null}
                <ClipLink url={clip.url} platform={clip.platform} />
              </div>
              <ClipViews figure={clip.figure} locale={locale} />
              {row ? (
                <dl className="text-small flex flex-wrap content-start gap-x-7 gap-y-1">
                  <div className="flex flex-col">
                    <dt className="text-micro text-muted">{t('submitted')}</dt>
                    <dd className="font-medium">{formatDate(row.submitted_at, locale)}</dd>
                  </div>
                  <div className="flex flex-col">
                    <dt className="text-micro text-muted">{t('spent')}</dt>
                    <dd>
                      <Amount halalas={row.reward} simulated={performance.is_simulated} locale={locale} />
                    </dd>
                  </div>
                </dl>
              ) : null}
            </>
          ),
        };
      })}
    />
  );
}
