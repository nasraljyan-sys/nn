'use client';

import type { ReactNode } from 'react';
import { EXAMPLE, useApp } from './app';
import { A } from '@/components/ui/tile';
import { Icon } from './icons';
import { cx, DemoTag } from './kit';
import { poster } from './player';
import { Head, phoneWide, Rail, Section, TileLink } from './base';

/** Four pages of the site worth reading first, each with a picture of what it explains. */
export function Guides() {
  const { t, lang } = useApp();
  const shot = (k: string) => `/media/${k}-${lang}.webp`;
  const guides: { href: string; title: string; text: string; art: ReactNode }[] = [
    { href: '/how-it-works', title: t('guides.howWork'), text: t('guides.fourStagesEachOneWhat'), art: <Board src={shot('s-campaign')} /> },
    { href: '/advertisers', title: t('guides.advertisers'), text: t('guides.whatCampaignGivesHowPrice'), art: <Phones src={shot('m-overview')} clip="p01" /> },
    { href: '/clippers', title: t('guides.clippers'), text: t('guides.howJoinRulesCuttingPosting'), art: <Board src={shot('s-wallet')} /> },
    { href: '/faq', title: t('guides.commonQuestions'), text: t('guides.shortAnswersAboutCampaignsClips'), art: <Asked /> },
  ];
  return (
    <Section id="guides">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('guides.guides')} title={t('guides.readBeforeStart')} sub={<span className="block text-balance">{t('guides.fourPagesAnswerWhatPeople')}</span>} />
          <Rail className="mt-10 lg:mt-14" grid="lg:grid-cols-4 lg:gap-5" label={t('guides.guides2')} items={guides.map((x) => (
            <article key={x.title} data-reveal className="group relative flex h-full flex-col rounded-stage border border-line bg-surface p-3 transition-colors duration-200 hover:border-blue-300">
              {x.art}
              <div className="flex flex-1 flex-col items-start px-3 pt-5 pb-2">
                <h3 className="h-item">{x.title}</h3>
                <p className="mt-2 mb-4 text-[15px] leading-[1.75] text-muted text-pretty">{x.text}</p>
                <A href={x.href} className="mt-auto inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-blue-700 after:absolute after:inset-0 after:rounded-stage">
                  {t('guides.readGuide')}<span className="sr-only">{t('guides.text', { title: x.title })}</span><Icon name="arrow" size={16} className="transition-[translate] duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </A>
              </div>
            </article>
          ))} />
          <p className="mt-5 flex flex-wrap items-center justify-center gap-2 text-micro text-muted lg:mt-7"><DemoTag />{t('guides.dashboardsPicturedOnesPreview')}</p>
          <div className="mt-7 flex justify-center lg:mt-9"><TileLink v="outline" href={EXAMPLE} className={phoneWide}>{t('guides.seeFullCampaign')}</TileLink></div>
        </div>
      )}
    </Section>
  );
}

/* ── The pictures ────────────────────────────────────────────────────────── */
function Frame({ pale = false, children }: { pale?: boolean; children: ReactNode }) {
  return (
    <div aria-hidden="true" className={cx('relative isolate aspect-[8/5] shrink-0 overflow-hidden rounded-control', pale ? 'bg-blue-100' : 'bg-blue-600')}>
      <svg viewBox="0 0 160 100" className="absolute inset-0 -z-10 size-full"><path d="M58 118 144 -2.400" strokeWidth="30" className={pale ? 'stroke-surface/70' : 'stroke-blue-700'} /></svg>
      {children}
    </div>
  );
}
/** One of our dashboards, slightly turned, running past the edge. */
function Board({ src }: { src: string }) {
  return <Frame><img src={src} alt="" width={1200} height={900} loading="lazy" decoding="async" className="absolute start-[9%] top-[17%] w-[88%] -rotate-4 rounded-control shadow-float transition-transform duration-500 ease-out-soft group-hover:-translate-y-1 group-hover:-rotate-3 rtl:rotate-4 rtl:group-hover:rotate-3" /></Frame>;
}
/** The dashboard on a phone, beside a clip on another. */
function Phones({ src, clip }: { src: string; clip: 'p01' }) {
  const body = 'absolute w-[33%] rounded-card bg-ink p-1 shadow-float transition-transform duration-500 ease-out-soft';
  return (
    <Frame pale>
      <span className={cx(body, 'start-[17%] top-[13%] -rotate-6 group-hover:-translate-y-1 rtl:rotate-6')}><img src={poster(clip)} alt="" width={540} height={960} loading="lazy" decoding="async" className="aspect-[1/2] w-full rounded-control object-cover" /></span>
      <span className={cx(body, 'end-[16%] top-[7%] rotate-4 group-hover:translate-y-1 rtl:-rotate-4')}><img src={src} alt="" width={780} height={1560} loading="lazy" decoding="async" className="aspect-[1/2] w-full rounded-control object-cover object-top" /></span>
    </Frame>
  );
}
/** Three of the questions as the page lists them. */
function Asked() {
  const { t } = useApp();
  const list = [t('guides.whatDoesCost'), t('guides.whoReviewsClips'), t('guides.whatIfSomeLeft')];
  return (
    <Frame pale>
      <span className="absolute start-[13%] top-[15%] grid w-[78%] rotate-3 gap-2 transition-transform duration-500 ease-out-soft group-hover:-translate-y-1 group-hover:rotate-2 rtl:-rotate-3 rtl:group-hover:-rotate-2">
        {list.map((x, i) => (
          <span key={x} className={cx('flex items-center justify-between gap-2 rounded-control px-3.5 py-2.5 font-display text-[16px] leading-6 font-bold shadow-card', i ? 'bg-surface text-ink' : 'bg-blue-600 text-surface')}>{x}<Icon name={i ? 'plus' : 'minus'} size={16} strokeWidth={2.2} className={i ? 'text-blue-600' : ''} /></span>
        ))}
      </span>
    </Frame>
  );
}
