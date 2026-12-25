'use client';

import { css } from './css';
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { EXAMPLE, useApp } from './app';
import { campaign, duhaDaily, formatDay, PLATFORM, type Platform } from './data';
import { formatCount } from './rules';
import { useCompact } from './charts';
import { Icon, PlatformIcon, type IconName } from './icons';
import { cx, DemoTag } from './kit';
import { Branch, Head, phoneWide, Rail, Section, TextLink, TileLink, useSeen } from './base';

const DUHA = campaign('duha');
const byPlatform = (k: Platform) => duhaDaily.reduce((a, d) => a + d[k], 0);

export function Problem() {
  const { t, section } = useApp();
  return (
    <Section id="problem">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('problem.problem')} title={t('problem.goodVideosRarelyTravelPast')} sub={t('problem.manyPeopleSkipAdsClip')} />
          <Rail label={t('problem.problemSolutionCommitments')} grid="lg:grid-cols-3 lg:gap-x-12 wide:gap-x-16" item="w-[88%] sm:w-[62%] md:w-[47%]" className="mt-10 md:mt-16" items={[<Heard key="1" />, <Solution key="2" />, <Commitments key="3" />]} />
          <Team href={section('booking')} />
        </div>
      )}
    </Section>
  );
}

/** One of the three columns: open on desktop, a hairline card on the phone's rail. */
function Column({ n, label, children }: { n: string; label: string; children: ReactNode }) {
  return (
    <article className="flex h-full flex-col max-lg:rounded-card max-lg:p-5 max-lg:ring-1 max-lg:ring-line max-lg:ring-inset">
      <h3 className="mb-4 flex items-center gap-2.5 text-[15px] font-semibold"><span aria-hidden="true" className="fig grid h-6 w-8 place-items-center rounded-chip bg-ink text-[13px] text-surface">{n}</span>{label}</h3>
      {children}
    </article>
  );
}

/* ── 01 ──────────────────────────────────────────────────────────────────── */
function Heard() {
  const { t, motion } = useApp();
  const [ref, seen] = useSeen<HTMLUListElement>();
  const said = [t('problem.trendingWithinDay'), t('problem.millionsViewsLowestPrice'), t('problem.payNowResultsLater')];
  const found: [string, string][] = [
    [t('problem.payImpressions'), t('problem.manyAdsBilledMomentThey')],
    [t('problem.oneAudience'), t('problem.oneInfluencersPostMostlyReaches')],
    [t('problem.numberNoSource'), t('problem.reportDoesNotSayWhere')],
  ];
  return (
    <Column n="01" label={t('problem.problem')}>
      <p className="text-small text-muted">{t('problem.whatUsuallyHear')}</p>
      <ul ref={ref} className="mt-2.5 grid gap-2.5">
        {said.map((x, i) => (
          <li key={x} className="font-display text-[19px] leading-7 font-bold text-muted xl:text-[21px]">
            <s className="relative inline-block whitespace-nowrap no-underline">{x}<span aria-hidden="true" className="absolute inset-x-0 top-[54%] h-0.5 origin-(--bar-origin) rounded-full bg-blue-600" ref={css({ transform: seen || motion !== 'full' ? 'none' : 'scaleX(0)', transition: motion === 'full' ? `transform 620ms var(--ease-out-soft) ${250 + i * 240}ms` : 'none' })} /></s>
          </li>
        ))}
      </ul>
      <h4 className="h-item mt-8">{t('problem.whatFindOutAfterwards')}</h4>
      <ul className="@container mt-4 grid flex-1 auto-rows-fr gap-2">
        {found.map(([a, b]) => <li key={a} className="grid content-center items-baseline gap-x-4 gap-y-1 rounded-card bg-blue-100 p-4 @min-[340px]:grid-cols-[minmax(0,6.6em)_minmax(0,1fr)]"><strong className="font-display text-[18px] leading-6 font-extrabold">{a}</strong><span className="text-[15px] leading-6 text-ink/80">{b}</span></li>)}
      </ul>
    </Column>
  );
}

/* ── 02 ──────────────────────────────────────────────────────────────────── */
function Solution() {
  const { t } = useApp();
  return (
    <Column n="02" label={t('problem.solution')}>
      <h4 className="h-item">{t('problem.seenSomethingWatchNotAd')}</h4>
      <p className="mt-2 text-[15px] leading-7 text-muted">{t('problem.takeVideoAlreadyHaveApproved')}</p>
      <div className="mt-5">
        <div className="relative aspect-[16/9.400] overflow-hidden rounded-card bg-ink">
          <img src="/media/wide.jpg" width={854} height={480} loading="lazy" alt={t('problem.guestHostTalkingPodcastStudio')} className="size-full object-cover" />
          <span className="absolute start-3 top-3 rounded-chip bg-surface px-2.5 py-1 text-small font-semibold text-ink">{t('problem.content')}</span>
        </div>
        <Branch n={2} height={36} />
        <ul className="grid grid-cols-2 gap-2">
          {(['tiktok', 'instagram'] as const).map((k) => (
            <li key={k} className="grid justify-items-center gap-1 rounded-card px-2 py-3.5 text-center ring-1 ring-line ring-inset">
              <span className="inline-flex items-center gap-1.5 text-small font-medium"><PlatformIcon name={k} size={14} />{t(PLATFORM[k])}</span>
              <span className="fig text-[25px]">{formatCount(byPlatform(k))}</span>
              <span className="text-small text-muted">{t('problem.approvedViews')}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-center text-small text-muted">{t('problem.duhaPodcastApprovedViewsClips', { views: formatCount(DUHA.views), accepted: DUHA.accepted })} <TextLink href={EXAMPLE}>{t('problem.seeCampaign')}</TextLink> <DemoTag className="ms-1 align-middle" /></p>
      </div>
    </Column>
  );
}

/* ── 03 ──────────────────────────────────────────────────────────────────── */
function Commitments() {
  const { t } = useApp();
  const lines = [
    t('problem.everyCountShowsSourceWhen'),
    t('problem.reviewerDecidesEveryClipRejected'),
    t('problem.rewardsNeverGoOverBudget'),
    t('problem.whatLeftBudgetSettledBack'),
  ];
  return (
    <Column n="03" label={t('problem.whatCommit')}>
      <h4 className="h-item">{t('problem.verifiedViewsWrittenTerms')}</h4>
      <ul className="mt-4 grid gap-3">
        {lines.map((x) => <li key={x} className="flex gap-3 text-[15px] leading-6"><span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-chip bg-blue-600 text-surface"><Icon name="check" size={13} strokeWidth={3} /></span>{x}</li>)}
      </ul>
      <Cumulative />
      <p className="mt-4 text-[15px] leading-7 text-muted"><strong className="font-semibold text-ink">{t('problem.whatDoNotPromise')}</strong> {t('problem.givenClipWillTakeOff')}</p>
    </Column>
  );
}

/** Approved views of the podcast campaign, added up day by day. One series, one axis, the last value written at the line's end. */
function Cumulative() {
  const { t, lang, dir, motion } = useApp();
  const compact = useCompact();
  const box = useRef<HTMLDivElement>(null);
  const [[w, H], setSize] = useState([0, 0]); // the plot fills whatever the column leaves it
  useLayoutEffect(() => {
    const el = box.current!;
    const read = () => setSize([el.clientWidth, el.clientHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [seenRef, seen] = useSeen<HTMLDivElement>();
  const svg = useRef<SVGSVGElement>(null);
  const [on, setOn] = useState<number | null>(null);
  const sums = useMemo(() => duhaDaily.reduce<number[]>((all, d) => [...all, (all.at(-1) ?? 0) + d.tiktok + d.instagram + d.youtube], []), []);
  const rtl = dir === 'rtl', top = 26, bottom = 24, axis = 52, max = 1300000, n = sums.length - 1;
  const inner = Math.max(10, w - axis - 6);
  const X = (i: number) => { const x = axis + (i / n) * inner; return rtl ? w - x : x; }; // time runs in the reading direction
  const Y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const line = sums.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const drawn = seen || motion !== 'full';
  const point = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(); const x = rtl ? r.right - e.clientX : e.clientX - r.left; setOn(Math.max(0, Math.min(n, Math.round(((x - axis) / inner) * n)))); };
  const key = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : e.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
    if (!step) return;
    e.preventDefault();
    setOn((v) => Math.max(0, Math.min(n, (v ?? (step > 0 ? -1 : n + 1)) + step)));
  };
  const day = (i: number) => formatDay(duhaDaily[i]!.day, lang);
  const total = sums[n]!;
  return (
    <div ref={seenRef} className="mt-6 flex flex-1 flex-col rounded-card bg-paper p-4">
      <p className="flex flex-wrap items-center justify-between gap-2 text-small font-semibold">{t('problem.approvedViewsCumulative')}<DemoTag className="text-muted" /></p>
      <div ref={box} dir="ltr" className="relative mt-2 min-h-[176px] flex-1">
        {w > 0 && (
          <svg ref={svg} width={w} height={H} role="img" tabIndex={0} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setOn(null)} onKeyDown={key} onBlur={() => setOn(null)} className="absolute inset-0 max-w-full touch-pan-y rounded-chip"
            aria-label={t('problem.approvedViewsDuhaPodcastCampaign', { sums: formatCount(sums[0]!), value: day(0), total: formatCount(total), n: day(n) })}>
            {[0, 500000, 1000000].map((v) => (
              <g key={v} className="text-muted">
                <line x1={rtl ? 0 : axis} x2={rtl ? w - axis : w} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v ? 0.16 : 0.42} />
                <text x={rtl ? w : 0} y={Y(v) + 4} textAnchor="start" direction={dir} fontSize="12" fill="currentColor">{compact(v)}</text>
              </g>
            ))}
            {[0, Math.round(n / 2), n].map((i, k) => (k !== 1 || inner > 230) && <text key={i} x={X(i)} y={H - 5} textAnchor={(['start', 'middle', 'end'] as const)[k]} direction={dir} fontSize="12" fill="currentColor" className="text-muted">{day(i)}</text>)}
            <path d={`${line}L${X(n)} ${Y(0)}L${X(0)} ${Y(0)}Z`} className="fill-blue-600" ref={css({ opacity: drawn ? 0.1 : 0, transition: motion === 'full' ? 'opacity 600ms ease-out 700ms' : 'none' })} />
            <path d={line} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={drawn ? 0 : 1} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="stroke-blue-600" ref={css({ transition: motion === 'full' ? 'stroke-dashoffset 1100ms var(--ease-out-soft) 100ms' : 'none' })} />
            {on !== null && <line x1={X(on)} x2={X(on)} y1={top - 6} y2={Y(0)} className="stroke-ink" strokeOpacity=".35" />}
            <g ref={css({ opacity: drawn ? 1 : 0, transition: motion === 'full' ? 'opacity 300ms ease-out 900ms' : 'none' })}>
              <circle cx={X(on ?? n)} cy={Y(sums[on ?? n]!)} r="4.500" className="fill-blue-600 stroke-paper" strokeWidth="2" />
              {on === null && <text x={X(n) + (rtl ? -4 : 4)} y={Y(total) - 11} textAnchor={rtl ? 'start' : 'end'} className="fill-ink font-display font-extrabold" fontSize="17">{formatCount(total)}</text>}
            </g>
          </svg>
        )}
        {on !== null && <p aria-live="polite" dir={dir} className="pointer-events-none absolute top-0 z-10 flex -translate-x-1/2 items-baseline gap-2 rounded-chip bg-ink px-2.5 py-1 text-micro whitespace-nowrap text-surface" ref={css({ left: Math.max(66, Math.min(w - 66, X(on))) })}><span className="text-blue-on">{day(on)}</span><span className="fig text-[14px]">{formatCount(sums[on]!)}</span></p>}
      </div>
    </div>
  );
}

/* ── Who runs it ─────────────────────────────────────────────────────────── */
function Team({ href }: { href: string }) {
  const { t, section } = useApp();
  const roles: [IconName, string][] = [['megaphone', 'bg-blue-600 text-surface'], ['eye', 'bg-ink text-surface'], ['receipt', 'bg-blue-100 text-blue-700']];
  return (
    <div data-reveal className="mt-12 flex flex-col gap-5 md:mt-16 lg:flex-row lg:items-center lg:gap-7">
      <span aria-hidden="true" className="flex shrink-0">{roles.map(([icon, c], i) => <span key={icon} className={cx('grid size-16 place-items-center rounded-card ring-4 ring-surface', c, i > 0 && '-ms-3.5')} ref={css({ zIndex: 3 - i })}><Icon name={icon} size={26} /></span>)}</span>
      <div className="min-w-0 flex-1">
        <h3 className="h-item">{t('problem.oneTeamRunsCampaign')}</h3>
        <p className="mt-1 max-w-[78ch] text-[15px] leading-7 text-muted">{t('problem.campaignManagerWritesBriefFollows')} <TextLink href={section('about')}>{t('problem.aboutLaqta')}</TextLink></p>
      </div>
      <TileLink href={href} className={cx('shrink-0 sm:max-lg:self-start', phoneWide)}>{t('problem.bookCall')}</TileLink>
    </div>
  );
}
