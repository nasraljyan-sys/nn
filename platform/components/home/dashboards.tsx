'use client';

import { css } from './css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EXAMPLE, useApp } from './app';
import { Icon, type IconName } from './icons';
import { cx, DemoTag } from './kit';
import { card, Head, Section, TextLink } from './base';

/* aria-disabled, not disabled: the button keeps its focus at either end of the row. */
const step = 'grid size-11 place-items-center rounded-control bg-surface text-ink ring-1 ring-line transition-colors hover:bg-blue-100 hover:text-blue-700 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-surface aria-disabled:hover:text-ink';

export function Dashboards() {
  const { t, lang, dir, motion, section } = useApp();
  const rail = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const slides: { img: string; who: string; icon: IconName; title: string; a: string; b: string; to: string; go: string }[] = [
    {
      img: 'overview', who: t('dashboards.advertiserDashboard'), icon: 'building', to: EXAMPLE, go: t('dashboards.seeCampaign'),
      title: t('dashboards.budgetViewEveryDay'),
      a: t('dashboards.whatSpentWhatHeldClips'),
      b: t('dashboards.underApprovedViewsEachPlatform'),
    },
    {
      img: 'campaign', who: t('dashboards.campaignPage'), icon: 'megaphone', to: EXAMPLE, go: t('dashboards.seeCampaign'),
      title: t('dashboards.episodeEverythingCut'),
      a: t('dashboards.seeWhereEachClipSits'),
      b: t('dashboards.openAdvertiserSeesClipperDoes'),
    },
    {
      img: 'review', who: t('dashboards.laqtaTeamDashboard'), icon: 'shield', to: section('safety'), go: t('dashboards.seeReview'),
      title: t('dashboards.termsFrontReviewer'),
      a: t('dashboards.reviewerWatchesClipBesideCampaigns'),
      b: t('dashboards.acceptAskEditRejectLast'),
    },
    {
      img: 'reports', who: t('dashboards.advertiserDashboard'), icon: 'building', to: `${EXAMPLE}#report`, go: t('dashboards.seeReport'),
      title: t('dashboards.reportCanWorkOutYourself'),
      a: t('dashboards.actualCostPerThousandWhat'),
      b: t('dashboards.viewsDayDayEachPlatform'),
    },
    {
      img: 'wallet', who: t('dashboards.clipperDashboard'), icon: 'scissors', to: '/clippers', go: t('dashboards.seeClippers'),
      title: t('dashboards.clipperSeesHowRewardWas'),
      a: t('dashboards.eachLineWalletShowsViews'),
      b: t('dashboards.budgetRiyalsStaysPrivateClippers'),
    },
  ];
  const n = slides.length;
  const to = useCallback((i: number, smooth = true) => { const el = rail.current; if (el) el.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * el.clientWidth * (dir === 'rtl' ? -1 : 1), behavior: smooth && motion === 'full' ? 'smooth' : 'auto' }); }, [dir, motion, n]);
  const now = useRef(0);
  useEffect(() => { // the same slide stays in place when the screen turns, resizes or changes language
    const ro = new ResizeObserver(() => to(now.current, false));
    if (rail.current) ro.observe(rail.current);
    return () => ro.disconnect();
  }, [to]);
  const onScroll = () => { const el = rail.current; if (el) { now.current = Math.round(Math.abs(el.scrollLeft) / el.clientWidth); setAt(now.current); } };
  const roles: IconName[] = ['building', 'shield', 'scissors'];
  const facts = [
    { k: t('dashboards.everyCount'), v: t('dashboards.sourceTimeBeside') },
    { k: t('dashboards.eachRejectionEdit'), v: t('dashboards.writtenReason') },
    { k: t('dashboards.eachMoneyMovement'), v: t('dashboards.matchingEntry') },
  ];
  return (
    <Section id="dashboards">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('dashboards.proof')} title={t('dashboards.dashboardsBehindEveryNumber')} sub={t('dashboards.sameScreensAdvertiserClipperTeam')} />
          <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-[minmax(0,390fr)_minmax(0,840fr)] lg:gap-14">
            <div data-reveal className="flex flex-col justify-between gap-7 lg:pb-[68px]">
              <div className="grid gap-4 max-lg:justify-items-center max-lg:text-center">
                <span aria-hidden="true" className="flex">{roles.map((k, i) => <span key={k} className={cx('grid size-13 place-items-center rounded-card ring-4 ring-surface', i > 0 && '-ms-2.5', ['bg-blue-600 text-surface', 'bg-ink text-surface', 'bg-blue-100 text-blue-700'][i])}><Icon name={k} size={23} /></span>)}</span>
                <div className="grid gap-1.5"><h3 className="h-item">{t('dashboards.threeDashboardsOneFigureAll')}</h3><p className="max-w-[44ch] text-[15px] leading-[1.75] text-muted text-pretty">{t('dashboards.countReviewerApprovesOneAdvertiser')}</p></div>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-center">
                {facts.map((x, i) => <div key={i} className={cx(card, 'grid content-center gap-1 px-3 py-4', i === 0 && 'col-span-2')}><dt className="text-[13px] leading-snug text-muted">{x.k}</dt><dd className="font-display text-[19px] leading-tight font-bold">{x.v}</dd></div>)}
              </dl>
            </div>
            <div data-reveal role="group" aria-roledescription={t('dashboards.carousel')} aria-label={t('dashboards.screensDashboards')} className="min-w-0"
              onKeyDown={(e) => { const d = e.key === 'ArrowLeft' ? (dir === 'rtl' ? 1 : -1) : e.key === 'ArrowRight' ? (dir === 'rtl' ? -1 : 1) : 0; if (d) { e.preventDefault(); to(at + d); } }}>
              <div className="overflow-hidden rounded-stage bg-surface ring-1 ring-line">
                <ul ref={rail} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
                  {slides.map((s, i) => (
                    <li key={s.img} inert={i !== at} aria-label={`${i + 1} / ${n}`} className="grid w-full shrink-0 snap-start snap-always content-start p-1.5 md:grid-cols-[minmax(0,1.38fr)_minmax(0,1fr)]">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[15px] bg-paper ring-1 ring-line-soft md:aspect-auto md:min-h-[364px]">
                        <img src={`/media/s-${s.img}-${lang}.webp`} alt={t('dashboards.screenshot', { who: s.who, title: s.title, value: s.who.toLowerCase() })} width={1200} height={900} loading="lazy" className="absolute inset-0 size-full object-cover" ref={css({ objectPosition: dir === 'rtl' ? '100% 0' : '0 0' })} />
                      </div>
                      <div className="flex min-w-0 flex-col items-start gap-3 px-3.5 pt-5 pb-5 md:px-6 md:py-6">
                        <span className="inline-flex items-center gap-2 text-small font-medium text-blue-700"><Icon name={s.icon} size={17} />{s.who}</span>
                        <h3 className="h-item">{s.title}</h3>
                        <p className="text-[15px] leading-[1.8] text-muted text-pretty md:text-[16px]">{s.a}</p>
                        <p className="text-[15px] leading-[1.8] text-muted text-pretty md:text-[16px]">{s.b}</p>
                        <p className="mt-auto w-full border-t border-line pt-3.5"><TextLink href={s.to} className="inline-flex min-h-8 items-center gap-1.5">{s.go}<Icon name="arrow" size={16} /></TextLink></p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <DemoTag className="text-muted" />
                <button type="button" aria-label={t('dashboards.previousScreen')} aria-disabled={at === 0} onClick={() => to(at - 1)} className={cx(step, 'ms-auto')}><Icon name="next" size={20} className="rotate-180" /></button>
                <button type="button" aria-label={t('dashboards.nextScreen')} aria-disabled={at === n - 1} onClick={() => to(at + 1)} className={step}><Icon name="next" size={20} /></button>
                <p aria-live="polite" className="ms-2 min-w-9 text-end" dir="ltr"><span className="sr-only">{t('dashboards.screen', { value: at + 1, n })}</span><span aria-hidden="true" className="fig text-[24px]">{at + 1}</span><span aria-hidden="true" className="fig text-[16px] font-normal text-muted">/{n}</span></p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
