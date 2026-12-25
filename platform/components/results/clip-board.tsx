'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import type { Platform } from '@/lib/campaigns/types';
import { formatCount } from '@/lib/money';
import { Icon } from '@/components/ui/icon';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { TileArt } from './tile-art';

export interface BoardClip {
  id: string;
  platform: Platform;
  platformName: string;
  handle: string;
  /** What its tile is drawn from: its address. */
  seed: string;
  views: number;
  /** Where the figure came from and when it was read, in words. */
  reading: string;
  /** Everything about it, written by the server: the figure with its source, its link, its money. */
  detail: ReactNode;
}
export interface BoardPlatform {
  platform: Platform;
  name: string;
  views: number;
  clips: number;
  /** Whole percent of all approved views. */
  share: number;
  shareText: string;
  /** Source and time of its latest reading. */
  note: string;
}

/** How much of the drawing the tallest column takes, in percent: the rest is for the figure above it. */
const TALLEST = 86;
/** The lowest a column gets, so that its mark still fits. */
const LOWEST = 11;

/**
 * The approved views in total beside each platform's, and under them the clips themselves as
 * a chart: every clip stands on one line, as high as its approved views, with the exact figure
 * above it. Choosing a platform keeps only its clips. Pointing at a clip, moving to it with
 * the keyboard or pressing it shows what is known of it beside or under the chart. The same
 * figures are a table for screen readers.
 */
export function ClipBoard({
  total,
  totals,
  platforms,
  clips,
  accepted,
  allHref,
  headingLevel = 2,
}: {
  /** The figure of all of them, with its source, written by the server. */
  total: ReactNode;
  totals: { views: number; clips: number };
  platforms: BoardPlatform[];
  /** Highest first. */
  clips: BoardClip[];
  /** A line beside the title: how many were accepted. */
  accepted?: ReactNode;
  allHref: string;
  headingLevel?: 2 | 3;
}) {
  const t = useTranslations('results.board');
  const [only, setOnly] = useState<Platform | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [near, setNear] = useState<string | null>(null);

  const shown = only === null ? clips : clips.filter(({ platform }) => platform === only);
  const scope = platforms.find(({ platform }) => platform === only) ?? null;
  const top = shown[0]?.views ?? 0;
  const lit = shown.find(({ id }) => id === near) ?? shown.find(({ id }) => id === chosen) ?? null;
  const read = lit ?? shown[0] ?? null;
  const rest = {
    views: Math.max(0, (scope ?? totals).views - shown.reduce((sum, { views }) => sum + views, 0)),
    clips: Math.max(0, (scope ?? totals).clips - shown.length),
  };
  /** A few columns leave room beside them for what is known of the chosen one. */
  const beside = shown.length <= 5;
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const pick = (platform: Platform | null) => {
    setOnly(platform);
    setChosen(null);
    setNear(null);
  };
  const cell = 'relative min-w-0 px-4 py-3 transition-colors duration-150 md:px-5';
  const cover = 'absolute inset-0 size-full -outline-offset-3';
  const compares = platforms.length > 1;

  return (
    <div className="min-w-0 overflow-hidden rounded-card bg-surface ring-1 ring-line">
      <div {...(compares ? { role: 'group', 'aria-label': t('compare') } : {})} className={`grid border-b border-line md:grid-flow-col md:auto-cols-fr ${compares ? 'md:grid-cols-[1.4fr]' : ''}`}>
        <div data-on={compares && only === null ? '' : undefined} className={`group/cell ${cell} ${compares && only === null ? 'bg-blue-100' : compares ? 'hover:bg-line-soft' : ''}`}>
          {total}
          {compares ? (
            <button type="button" aria-pressed={only === null} onClick={() => pick(null)} className={cover}>
              <span className="sr-only">{t('all')}</span>
            </button>
          ) : null}
        </div>
        {compares
          ? platforms.map((row) => (
              <div key={row.platform} className={`${cell} border-t border-line md:border-s md:border-t-0 ${only === row.platform ? 'bg-blue-100' : 'hover:bg-line-soft'}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 md:gap-y-0.5">
                  <p className={`text-micro flex items-center gap-1.5 font-medium md:basis-full ${only === row.platform ? 'text-blue-700' : 'text-muted'}`}>
                    <PlatformIcon platform={row.platform} className="size-[13px]" />
                    {row.name}
                  </p>
                  <p className="num ms-auto text-[19px] leading-tight font-extrabold md:ms-0 md:text-[23px]">{formatCount(row.views)}</p>
                  <p className="text-small num font-bold text-muted max-md:w-11 max-md:text-end">
                    {row.shareText}
                    <span className="sr-only"> {t('ofViews')}</span>
                  </p>
                </div>
                <svg aria-hidden="true" viewBox="0 0 100 4" preserveAspectRatio="none" className="mt-1.5 block h-1 w-full rounded-full bg-line md:mt-2 rtl:-scale-x-100">
                  <rect width={row.share} height="4" className={only === row.platform ? 'fill-blue-600' : 'fill-blue-300'} />
                </svg>
                <p className="text-micro mt-1.5 text-muted">{row.note}</p>
                <button type="button" aria-pressed={only === row.platform} onClick={() => pick(only === row.platform ? null : row.platform)} className={cover}>
                  <span className="sr-only">{row.name}</span>
                </button>
              </div>
            ))
          : null}
      </div>

      <div className="px-4 pt-4 pb-4 md:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <Heading className="t-h4">{scope ? t('titleOf', { platform: scope.name }) : t('title')}</Heading>
          {accepted && scope === null ? <p className="text-small text-muted">{accepted}</p> : null}
        </div>
        {compares ? (
          <p role="status" className="sr-only">
            {t('showing', { platform: scope?.name ?? t('all') })}
          </p>
        ) : null}

        <div className={beside ? 'desk:grid desk:grid-cols-[minmax(0,1fr)_280px] desk:gap-x-8' : ''}>
          {/* On phones the columns scroll sideways inside their own box. */}
          <div className="no-scrollbar relative -mx-4 overflow-x-auto px-2.5 md:mx-0 md:px-0">
            <ol key={only ?? ''} aria-label={t('title')} onPointerLeave={() => setNear(null)} className="flex w-max min-w-full md:w-auto">
              {shown.map((clip, index) => {
                const dim = lit !== null && lit.id !== clip.id;
                return (
                  <li key={clip.id} className="flex w-[94px] shrink-0 md:w-auto md:max-w-[152px] md:min-w-0 md:flex-1 md:shrink">
                    <button
                      type="button"
                      aria-pressed={chosen === clip.id}
                      onClick={() => setChosen(chosen === clip.id ? null : clip.id)}
                      onPointerEnter={(event) => {
                        if (event.pointerType === 'mouse') setNear(clip.id);
                      }}
                      onFocus={() => setNear(clip.id)}
                      onBlur={() => setNear(null)}
                      className="flex w-full min-w-0 flex-col text-start -outline-offset-2"
                    >
                      <span className="flex h-[238px] w-full flex-col items-stretch justify-end border-b-2 border-ink px-1.5 md:h-[300px]">
                        <span className={`num mb-1.5 text-center leading-none font-extrabold ${index === 0 ? 'text-[21px] text-blue-700' : 'text-[16px]'}`}>{formatCount(clip.views)}</span>
                        <svg
                          aria-hidden="true"
                          width="100%"
                          height={`${Math.max(LOWEST, top === 0 ? 0 : (clip.views / top) * TALLEST)}%`}
                          className={`shrink-0 origin-bottom animate-rise rounded-t-[10px] transition-opacity duration-150 ${dim ? 'opacity-40' : ''}`}
                        >
                          <TileArt seed={clip.seed} />
                          <svg x="9" y="9" width="16" height="16" className="text-surface">
                            <PlatformIcon platform={clip.platform} className="" />
                          </svg>
                        </svg>
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5 px-1.5 pt-2">
                        {/* Its own direction, so that a long name loses its end and not its beginning. */}
                        <span dir="ltr" className={`truncate text-[12.5px] leading-snug font-semibold rtl:text-end ${lit?.id === clip.id ? 'text-blue-700' : ''}`}>
                          @{clip.handle}
                        </span>
                        <span className="text-micro truncate text-muted">{clip.platformName}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
              <li className="flex min-w-[112px] flex-1 flex-col">
                <span className="flex h-[238px] flex-col justify-end border-b-2 border-ink ps-3 pb-3 md:h-[300px]">
                  {rest.views > 0 ? (
                    <>
                      <span className="num self-start text-[17px] leading-tight font-extrabold text-muted">{formatCount(rest.views)}</span>
                      {rest.clips > 0 ? <span className="text-micro text-muted">{t('rest', { count: rest.clips, shown: formatCount(rest.clips) })}</span> : null}
                    </>
                  ) : null}
                </span>
                <Link href={allHref} className="text-small inline-flex min-h-11 items-center gap-1 self-start ps-3 font-semibold text-blue-700 underline-offset-4 hover:underline">
                  {t('allClips')}
                  <Icon name="arrow" flip className="size-4" />
                </Link>
              </li>
            </ol>
          </div>
          {read ? (
            <div aria-live="polite" className={`mt-3 border-t border-line-soft pt-3 ${beside ? 'desk:mt-0 desk:flex desk:flex-col desk:justify-end desk:border-t-0 desk:pb-14' : ''}`}>
              <div className={beside ? 'grid gap-x-8 gap-y-3 md:grid-cols-2 desk:grid-cols-1' : 'grid gap-x-8 gap-y-3 md:grid-cols-[minmax(0,1.4fr)_auto_minmax(0,1fr)]'}>{read.detail}</div>
            </div>
          ) : (
            <p className="text-small mt-3 text-muted">{t('noneHere')}</p>
          )}
        </div>

        {/* The box is what hides it: a table by itself keeps its width. */}
        <div className="sr-only">
        <table>
          <caption>{t('title')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('clip')}</th>
              <th scope="col">{t('views')}</th>
              <th scope="col">{t('reading')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((clip) => (
              <tr key={clip.id}>
                <th scope="row">
                  <bdi dir="ltr">@{clip.handle}</bdi> · {clip.platformName}
                </th>
                <td>{formatCount(clip.views)}</td>
                <td>{clip.reading}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
