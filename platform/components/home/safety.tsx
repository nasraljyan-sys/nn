'use client';

import { css } from './css';
import type { ReactNode } from 'react';
import { EXAMPLE, useApp } from './app';
import { campaign, clip, formatDay, formatStamp, PLATFORM, readAt, readings, type Clip } from './data';
import { formatCount, rewardFor } from './rules';
import { Icon, PlatformIcon } from './icons';
import { Badge, ClipStatusBadge, Count, cx, DemoTag, Money, SourceTag } from './kit';
import { poster } from './player';
import { Head, phoneWide, Rolling, Section, TextLink, TileLink, useSeen } from './base';

/** One question: a pale stage with a piece of the product on it, then the answer in words. */
function Answer({ stage, note, q, children }: { stage: ReactNode; note: string; q: string; children: ReactNode }) {
  return (
    <article data-reveal className="grid content-start lg:row-span-3 lg:grid-rows-subgrid lg:content-normal lg:gap-y-0">
      <div className="grid grid-rows-[1fr_auto] overflow-hidden rounded-card bg-paper ring-1 ring-line-soft lg:min-h-[412px]">
        <div className="grid min-w-0 place-items-center px-4 pt-6 pb-5 md:px-6 lg:py-4">{stage}</div>
        <p className="flex min-h-11 items-center justify-between gap-3 border-t border-line px-4 py-2 text-[13px] text-muted md:px-5">{note}<DemoTag className="shrink-0" /></p>
      </div>
      <h3 className="h-item mt-5">{q}</h3>
      <div className="mt-2 grid max-w-[62ch] justify-items-start gap-3 text-[15px] leading-[1.8] text-muted text-pretty md:text-[16px]">{children}</div>
    </article>
  );
}
const box = 'rounded-card bg-surface ring-1 ring-line';
const Handle = ({ x }: { x: Clip }) => { const { t } = useApp(); return <span className="flex min-w-0 items-center gap-1.5 overflow-hidden text-micro text-muted"><PlatformIcon name={x.platform} size={12} /><span className="max-sm:sr-only">{t(PLATFORM[x.platform])}</span><bdi dir="ltr" className="truncate">{x.handle}</bdi></span>; };
const Still = ({ x, className = 'h-12 w-9' }: { x: Clip; className?: string }) => <img src={poster(x.media)} alt="" width={36} height={48} loading="lazy" className={cx('shrink-0 rounded-chip bg-ink object-cover', className)} />;

/* ── 1. Three submissions, three decisions ───────────────────────────────── */
function Decisions() {
  const { t } = useApp();
  const [ref, seen] = useSeen<HTMLUListElement>();
  const row = (x: Clip, i: number, main = false) => (
    <li key={x.id} className={cx(box, 'min-w-0', main ? 'relative z-10 shadow-float' : 'mx-2.5')}>
      <div className={cx('flex items-center gap-3', main ? 'p-3.5' : 'p-2.5')}>
        <Still x={x} className={main ? 'h-14 w-[42px]' : undefined} />
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0.5"><p className={cx('font-semibold', main ? 'line-clamp-2 text-[15px] leading-snug' : 'truncate text-small')}>{t(x.title)}</p><Handle x={x} /></div>
        <span className={cx('transition-[opacity,transform] duration-300 ease-out-soft', !seen && 'scale-75 opacity-0')} ref={css({ transitionDelay: `${250 + i * 180}ms` })}><ClipStatusBadge s={x.status} /></span>
      </div>
      {main && x.reason && <p className="mx-3.5 grid gap-0.5 border-t border-line py-3 text-small"><strong className="font-semibold">{t(x.reason.text)}</strong><span className="text-muted">{t(x.reason.note)}</span></p>}
    </li>
  );
  return <ul ref={ref} className="grid w-full max-w-[404px] gap-2.5">{row(clip('c01'), 0)}{row(clip('c16'), 1, true)}{row(clip('c15'), 2)}</ul>;
}

/* ── 2. Whose account is it: a code in the bio, read by a person ─────────── */
const CODE = 'LQ-4F82C1';
function Ownership() {
  const { t } = useApp();
  const x = clip('c01');
  const checks = [t('safety.codeBio'), t('safety.personOpenedProfile'), t('safety.clipsTakenAccountOnly')];
  const code = <span dir="ltr" className="fig rounded-chip bg-blue-100 px-2 py-1 text-[17px] text-blue-700 ring-1 ring-blue-300">{CODE}</span>;
  return (
    <div className="grid w-full max-w-[600px] items-center sm:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)]">
      <div className={cx(box, 'min-w-0 overflow-hidden')}>
        <p className="flex items-center justify-between border-b border-line px-4 py-2.5 text-micro text-muted"><span className="inline-flex items-center gap-1.5"><PlatformIcon name={x.platform} size={13} />{t(PLATFORM[x.platform])}</span>{t('safety.clippersProfile')}</p>
        <div className="grid justify-items-center gap-1 px-4 pt-4 pb-4 text-center">
          <span aria-hidden="true" className="grid size-13 place-items-center rounded-full bg-ink font-display text-[24px] font-bold text-surface">{t('safety.r')}</span>
          <p className="mt-1 font-semibold" dir="ltr">{x.handle}</p>
          <p className="text-micro text-muted">{t('safety.clipsAboutSmallBusinesses')}</p>
          <div className="mt-1.5">{code}</div>
        </div>
        <div aria-hidden="true" className="hidden grid-cols-3 gap-0.5 sm:grid">{(['p01', 'p04', 'p08'] as const).map((m) => <img key={m} src={poster(m)} alt="" loading="lazy" width={90} height={64} className="h-16 w-full object-cover object-[50%_22%]" />)}</div>
      </div>
      <div aria-hidden="true" className="relative grid h-9 place-items-center sm:h-auto">
        <svg viewBox="0 0 56 2" preserveAspectRatio="none" className="hidden h-0.5 w-full text-blue-600 sm:block"><path d="M0 1H56" fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" className="dash-flow" /></svg>
        <svg viewBox="0 0 2 36" preserveAspectRatio="none" className="h-full w-0.5 text-blue-600 sm:hidden"><path d="M1 0V36" fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" className="dash-flow" /></svg>
      </div>
      <div className={cx(box, 'relative z-10 min-w-0 shadow-float')}>
        <p className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5"><span className="text-small font-semibold">{t('safety.accountCheck')}</span><Badge tone="ok">{t('safety.verified')}</Badge></p>
        <div className="grid gap-1 px-4 pt-3.5"><span className="text-micro text-muted">{t('safety.codeLook')}</span><span className="justify-self-start">{code}</span></div>
        <ul className="mt-3.5 grid gap-2 border-t border-line px-4 py-3.5 text-small">{checks.map((c) => <li key={c} className="flex items-start gap-2"><Icon name="check" size={16} strokeWidth={2.4} className="mt-[3px] text-blue-600" />{c}</li>)}</ul>
      </div>
    </div>
  );
}

/* ── 3. Where the count came from ────────────────────────────────────────── */
function Growth({ x }: { x: Clip }) {
  const { t, lang } = useApp();
  const v = readings(x), max = x.views * 1.12, W = 100, H = 100;
  const at = v.map((n, i) => [(i / (v.length - 1)) * W, H - (n / max) * H] as const);
  const line = at.map(([a, b], i) => `${i ? 'L' : 'M'}${a} ${b}`).join('');
  return (
    <figure className="grid gap-1.5" aria-label={t('safety.approvedReadingsGrowingViews', { views: formatCount(x.views) })}>
      <div className="relative h-[84px]">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" className="rtl:-scale-x-100 absolute inset-0 size-full overflow-visible">
          <path d="M0 100H100" className="stroke-line" vectorEffect="non-scaling-stroke" />
          <path d={`${line}L${W} ${H}L0 ${H}Z`} className="fill-blue-100" />
          <path d={line} fill="none" className="stroke-blue-600" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {at.slice(1).map(([a, b], i, all) => <span key={i} aria-hidden="true" className={cx('absolute rounded-full', i === all.length - 1 ? 'size-3 bg-blue-600 ring-3 ring-surface' : 'size-1.5 bg-surface ring-2 ring-blue-600')} ref={css({ insetInlineStart: `${a}%`, top: `${b}%`, transform: 'translate(var(--half), -50%)', ['--half' as string]: lang === 'ar' ? '50%' : '-50%' })} />)}
      </div>
      <figcaption className="flex justify-between text-micro text-muted"><span>{t('safety.posted')} {formatDay(x.postedAt, lang)}</span><span>{formatDay(readAt(x).slice(0, 10), lang)}</span></figcaption>
    </figure>
  );
}
function Readings() {
  const { t, lang } = useApp();
  const auto = clip('c01'), hand = clip('c04');
  return (
    <div className="grid w-full max-w-[600px] gap-3 sm:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] sm:gap-0">
      <div className={cx(box, 'grid min-w-0 content-start gap-3 p-4 sm:pe-10 md:p-5 md:pe-11')}>
        <div className="flex items-center gap-2.5"><Still x={auto} className="h-10 w-[30px]" /><div className="grid min-w-0 grid-cols-[minmax(0,1fr)]"><p className="truncate text-small font-semibold">{t(auto.title)}</p><Handle x={auto} /></div></div>
        <div className="grid justify-items-start gap-1"><span className="text-micro text-muted">{t('safety.approvedViews')}</span><Rolling value={formatCount(auto.views)} className="text-[36px]" /><SourceTag source="platform" at={readAt(auto)} /></div>
        <Growth x={auto} />
      </div>
      <div className={cx(box, 'relative z-10 grid min-w-0 content-start gap-3 p-4 shadow-float sm:-ms-4 sm:mt-12 sm:self-start md:p-5')}>
        <div className="flex items-center gap-2.5"><Still x={hand} className="h-10 w-[30px]" /><div className="grid min-w-0 grid-cols-[minmax(0,1fr)]"><p className="truncate text-small font-semibold">{t(hand.title)}</p><Handle x={hand} /></div></div>
        <div className="grid justify-items-start gap-1"><span className="text-micro text-muted">{t('safety.approvedViews')}</span><Count v={hand.views} className="text-[28px]" /><span className="inline-flex items-center gap-1 text-micro text-muted"><Icon name="pencil" size={13} />{t('safety.enteredHand')}{formatStamp(readAt(hand), lang)}</span></div>
        <div className="flex items-center gap-2.5 rounded-control bg-paper p-2.5">
          <span aria-hidden="true" className="flex h-11 w-8 shrink-0 flex-col justify-between rounded-chip bg-ink p-1.5"><span className="h-0.5 w-3 rounded-full bg-surface/50" /><span className="flex h-5 items-end gap-0.5">{[35, 55, 78, 100].map((h) => <span key={h} className="flex-1 rounded-[1px] bg-blue-300" ref={css({ height: `${h}%` })} />)}</span></span>
          <p className="grid min-w-0 text-micro"><strong className="text-small font-semibold">{t('safety.proofAttached')}</strong><span className="text-muted">{t('safety.approvedReviewer')}</span></p>
          <Icon name="check" size={18} strokeWidth={2.4} className="ms-auto text-ok-fg" />
        </div>
      </div>
    </div>
  );
}

/* ── 4. Views that do not look right: two readings of one burger clip, six hours apart ── */
const HELD = { now: 44000, next: 132000 };
function Flagged() {
  const { t } = useApp();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const { now, next } = HELD;
  const terms = campaign('corner');
  const stopped = rewardFor(next, terms).total - rewardFor(now, terms).total;
  const px = (v: number) => (v / next) * 124;
  const grow = 'origin-bottom transition-transform duration-700 ease-out-soft';
  const steps = [
    { on: true, a: t('safety.systemRaisedFlag'), b: null },
    { on: true, a: t('safety.extraRewardHold'), b: <Money v={stopped} sim className="text-[16px]" /> },
    { on: false, a: t('safety.awaitingPerson'), b: null },
  ];
  return (
    <div ref={ref} className={cx(box, 'w-full max-w-[404px] shadow-float')}>
      <div className="flex items-start gap-3 border-b border-line p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-no-bg max-sm:hidden text-no-fg"><Icon name="flag" size={19} /></span>
        <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">{t('safety.viewsTripledSixHours')}</p>
        <Badge tone="no">{t('safety.openFlag')}</Badge>
      </div>
      <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-5 p-4 pt-5">
        <div className="grid grid-cols-2 items-end gap-2.5 text-center" role="img" aria-label={t('safety.twoReadings0230Approved', { now: formatCount(now), next: formatCount(next) })}>
          <div className="grid gap-1.5"><Count v={now} className="text-[13px]" /><span className={cx('rounded-t-chip bg-blue-600', grow, !seen && 'scale-y-0')} ref={css({ height: px(now) })} /><span className="fig text-micro font-normal text-muted">02:30</span></div>
          <div className="grid gap-1.5"><Count v={next} className="text-[13px] text-no-fg" /><span className={cx('grid content-end overflow-hidden rounded-t-chip border-2 border-b-0 border-dashed border-no-fg/45 bg-no-bg', grow, !seen && 'scale-y-0')} ref={css({ height: px(next), transitionDelay: '260ms' })}><span className="bg-blue-300" ref={css({ height: px(now) })} /></span><span className="fig text-micro font-normal text-muted">08:30</span></div>
        </div>
        <ol className="grid content-center gap-3.5 text-small">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-2.5">
              <span aria-hidden="true" className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', s.on ? 'bg-ink text-surface' : 'border-2 border-dashed border-muted/60')}>{s.on && <Icon name="check" size={12} strokeWidth={3} />}</span>
              <span className="grid gap-0.5"><span className={s.on ? 'font-medium' : 'font-semibold text-blue-700'}>{s.a}</span>{s.b}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function Safety() {
  const { t, section } = useApp();
  return (
    <Section id="safety">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('safety.brandSafety')} title={t('safety.howProtectBrandAccountsDo')} sub={t('safety.clippersPostTheirOwnAccounts')} />
          <div className="mt-10 grid gap-12 md:mt-14 lg:gap-y-16 xl:px-7">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_auto_auto] lg:gap-x-12 lg:gap-y-0 xl:gap-x-16">
              <Answer stage={<Decisions />} note={t('safety.everyRejectionEditRequestHas')} q={t('safety.whoAppliesTerms')}>
                <p>{t('safety.reviewerTeamWatchesEveryClip')}</p>
                <TextLink href={EXAMPLE}>{t('safety.seeDecisionsFullCampaign')}</TextLink>
              </Answer>
              <Answer stage={<Ownership />} note={t('safety.codeBioProvesWhoHolds')} q={t('safety.doesAccountReallyBelongThem')}>
                <p>{t('safety.giveEachClipperCodePlace')}</p>
              </Answer>
            </div>
            <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_auto_auto] lg:gap-x-12 lg:gap-y-0 xl:gap-x-16">
              <Answer stage={<Readings />} note={t('safety.sourceTimeAlwaysSitBeside')} q={t('safety.whereDidCountCome')}>
                <p>{t('safety.readPlatformThroughOfficialInterfaces')}</p>
              </Answer>
              <Answer stage={<Flagged />} note={t('safety.systemPointsPersonDecides')} q={t('safety.ifViewsDoNotLook')}>
                <p>{t('safety.unusualJumpBetweenTwoReadings')}</p>
              </Answer>
            </div>
          </div>
          <div data-reveal className="mt-12 flex justify-center md:mt-16"><TileLink v="outline" href={section('booking')} className={phoneWide}>{t('safety.bookCall')}</TileLink></div>
        </div>
      )}
    </Section>
  );
}
