'use client';

import type { ReactNode } from 'react';
import { useApp } from './app';
import { clip, type ClipStatus, type MediaKey } from './data';
import { formatCount } from './rules';
import { Icon, PlatformIcon } from './icons';
import { cx, DemoTag, Tag } from './kit';
import { poster } from './player';
import { css } from './css';
import { Preview, usePosted } from './posted';
import { Branch, card, Head, phoneWide, Section, TileLink } from './base';

const CUTS: MediaKey[] = ['p01', 'p04', 'p03', 'p08', 'p11'];

/** The real episode of the settings file and the clips cut from it, once there are enough to show the idea. */
function useOneEpisode() {
  const { clips, episode } = usePosted();
  const cuts = clips.filter((clip) => clip.ofEpisode).slice(0, 5);
  return episode && cuts.length > 2 ? { episode, cuts } : { episode: null, cuts: [] };
}

/** One episode, several different clips: the real ones, or a drawing of the idea. */
function OneSource() {
  const { t } = useApp();
  const { episode, cuts } = useOneEpisode();
  if (episode) {
    return (
      <div className="mx-auto w-full max-w-[520px]">
        <div className="relative mx-auto aspect-video w-[56%] overflow-hidden rounded-card ring-1 ring-line"><Preview clip={episode} sizes="290px" className="size-full" /><span className="absolute start-2 bottom-2 rounded-chip bg-surface px-2 py-1 text-micro leading-none font-semibold text-ink">{t('posted.fullEpisode')}</span></div>
        <Branch n={cuts.length} height={40} className="my-1" />
        <div className="grid gap-2" ref={css({ gridTemplateColumns: `repeat(${cuts.length}, minmax(0, 1fr))` })}>{cuts.map((clip) => <Preview key={clip.id} clip={clip} sizes="130px" className="aspect-[9/16] w-full rounded-control ring-1 ring-line" />)}</div>
      </div>
    );
  }
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="relative mx-auto w-[56%] overflow-hidden rounded-card ring-1 ring-line"><img src={poster('wide')} alt="" width={1280} height={720} loading="lazy" className="aspect-video w-full object-cover" /><span className="absolute start-2 bottom-2 rounded-chip bg-surface px-2 py-1 text-micro leading-none font-semibold text-ink">{t('definition.episode')}</span></div>
      <Branch n={5} height={40} className="my-1" />
      <div className="grid grid-cols-5 gap-2">{CUTS.map((k) => <img key={k} src={poster(k)} alt="" width={360} height={640} loading="lazy" className="aspect-[9/16] w-full rounded-control object-cover ring-1 ring-line" />)}</div>
    </div>
  );
}

/** The same campaign on three people's accounts. */
function ManyAccounts() {
  const { t } = useApp();
  return (
    <div className="mx-auto flex w-full max-w-[360px] items-end justify-center px-4 pb-1 lg:max-xl:px-0">
      {['c02', 'c01', 'c06'].map((id, i) => { const x = clip(id); return (
        <div key={id} className={cx('w-[39%] shrink-0 rounded-card bg-surface p-1.5 ring-1 ring-line', i === 1 ? 'relative z-10 -mx-4 mb-3 shadow-float' : 'shadow-card', i === 0 && '-rotate-6 rtl:rotate-6', i === 2 && 'rotate-6 rtl:-rotate-6')}>
          <div className={cx('flex h-8 items-center gap-1 px-0.5 pb-1.5', i === 2 && 'ps-3.5')}><span className="grid size-5 shrink-0 place-items-center rounded-full bg-blue-100 text-blue-700 lg:max-xl:hidden"><Icon name="user" size={13} /></span><span dir="ltr" className="min-w-0 truncate text-[12px] font-medium">{x.handle}</span></div>
          <img src={poster(x.media)} alt="" width={360} height={640} loading="lazy" className="aspect-[9/14.5] w-full rounded-control object-cover object-bottom" />
          <div className={cx('flex items-center gap-1.5 px-0.5 pt-2 pb-0.5 text-micro', i === 2 && 'ps-5')}><PlatformIcon name={x.platform} size={13} /><span className="fig text-[14px]">{formatCount(x.views)}</span><span className="sr-only">{t('definition.approvedViews')}</span></div>
        </div>); })}
    </div>
  );
}

function Verdict({ s }: { s: ClipStatus }) {
  const { t } = useApp();
  const ok = s === 'approved';
  return <span className={cx('inline-flex h-7 shrink-0 items-center gap-1 rounded-chip px-2 text-micro font-semibold whitespace-nowrap', ok ? 'bg-ok-bg text-ok-fg' : 'bg-mute-bg text-mute-fg')}><Icon name={ok ? 'check' : 'close'} size={14} strokeWidth={2.4} /><span className="lg:max-xl:sr-only">{ok ? t('definition.accepted') : t('definition.notCounted')}</span></span>;
}
/** Three real rows of the review queue: two counted, one not, with the reason it was given. */
function Reviewed() {
  const { t } = useApp();
  return (
    <ul className="grid w-full gap-2.5">
      {['c05', 'c09', 'c16'].map((id) => { const x = clip(id); return (
        <li key={id} className={cx(card, 'flex items-center gap-3 p-2.5')}>
          <img src={poster(x.media)} alt="" width={360} height={640} loading="lazy" className={cx('h-16 w-11 shrink-0 rounded-chip object-cover', x.status !== 'approved' && 'opacity-55 grayscale')} />
          <span className="min-w-0 flex-1"><span className="block text-small leading-5 font-semibold">{t(x.title)}</span><span className="mt-0.5 block text-micro text-muted">{x.reason ? t(x.reason.text) : <><span className="fig text-[13px]">{formatCount(x.views)}</span> {t('definition.approvedViews')}</>}</span></span>
          <Verdict s={x.status} />
        </li>); })}
    </ul>
  );
}

export function Definition() {
  const { t, section } = useApp();
  const real = useOneEpisode().episode;
  const parts: { label: string; title: string; text: string; visual: ReactNode; note: string; tag: ReactNode }[] = [
    { label: t('definition.oneSource'), title: t('definition.manyClips'), text: t('definition.eachClipperPicksDifferentMoment'), visual: <OneSource />, note: real ? t('definition.clipsOfOneEpisode') : t('definition.fiveClipsOneEpisode'), tag: real ? <bdi>{real.account}</bdi> : <Tag>{t('definition.placeholderClips')}</Tag> },
    { label: t('definition.manyAccounts'), title: t('definition.newWayReachPeople'), text: t('definition.eachClipperPostsAccountHave'), visual: <ManyAccounts />, note: t('definition.threeAccountsTheirApprovedViews'), tag: <DemoTag /> },
    { label: t('definition.reviewedFirst'), title: t('definition.approvedViewsOnly'), text: t('definition.reviewerChecksEachClipAgainst'), visual: <Reviewed />, note: t('definition.visibleDecisionEveryClip'), tag: <DemoTag /> },
  ];
  return (
    <Section>
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('definition.definition')} title={t('definition.howContentReachesPeople')} />
          <div data-reveal className="mx-auto mt-5 grid max-w-[740px] grid-cols-1 justify-items-center gap-7 text-center">
            <p className="text-[17px] leading-[1.85] text-pretty text-muted md:text-balance md:text-[18px]">{t('definition.a')}<strong className="font-semibold text-ink">{t('definition.clipCampaign')}</strong>{t('definition.takesOneLongPieceContent')}</p>
            <TileLink v="outline" href={section('process')} className={phoneWide}>{t('definition.seeFourSteps')}</TileLink>
          </div>
          <ul data-reveal="children" className="mt-14 grid grid-cols-1 gap-x-10 gap-y-14 lg:mt-24 lg:grid-cols-3 lg:gap-x-10 xl:gap-x-16">
            {parts.map((x) => (
              <li key={x.label} className="grid grid-cols-1 content-start lg:row-span-2 lg:grid-rows-subgrid">
                <div><p className="text-small text-muted">{x.label}</p><h3 className="h-item mt-1.5">{x.title}</h3><p className="mt-2.5 text-[15px] leading-7 text-pretty text-muted">{x.text}</p></div>
                <figure className="mt-8 flex flex-col lg:mt-12"><div className="flex min-h-[290px] flex-1 items-end">{x.visual}</div><figcaption className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-micro text-muted">{x.note}{x.tag}</figcaption></figure>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
