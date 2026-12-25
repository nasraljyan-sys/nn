'use client';

import { A } from '@/components/ui/tile';
import { memo, startTransition, useState, type ReactNode } from 'react';
import type { PostedClip } from '@/lib/site/clip-player';
import { EXAMPLE, useApp } from './app';
import { css } from './css';
import { Icon, PlatformIcon } from './icons';
import { cx, Dialog } from './kit';
import { BELOW_CAPTIONS, PlayMark, Preview, usePosted } from './posted';
import { phoneWide, TileLink } from './base';
import { gsap, useGSAP } from './motion';
import { Story } from './story';

/** One word carried by a drawn stroke. */
function Stroke({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 top-[96%] h-[0.13em] w-full overflow-visible"><path data-stroke d="M3 10.500C52 4 128 2.500 197 6.500" pathLength={1} fill="none" className="stroke-blue-600" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
    </span>
  );
}

export function Hero() {
  const { t, lang, motion } = useApp();
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useGSAP(() => {
    if (motion !== 'full' || !root) return;
    gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.7 } })
      .from('[data-in]', { y: 22, stagger: 0.06, clearProps: 'transform' }, 0) // text stays readable from the first frame
      .fromTo('[data-stroke]', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 0.35);
  }, { scope: { current: root }, dependencies: [root, motion, lang], revertOnUpdate: true });
  const facts = [t('hero.rateWrittenBeforeStart'), t('hero.rejectedClipsCostNothing'), t('hero.whatLeftBudgetStaysYours')];
  return (
    <section ref={setRoot} aria-labelledby="hero-title" className="bg-surface pt-[104px] pb-10 md:pt-[124px] md:pb-12">
      <div className="shell grid justify-items-center text-center">
        <p data-in className="flex items-center gap-3 text-[14px] md:text-[15px]">
          <span aria-hidden="true" className="flex">{(['p01', 'coffee', 'football'] as const).map((k, i) => <img key={k} src={`/media/face-${k}.jpg`} alt="" width={36} height={36} className={cx('size-9 rounded-full object-cover ring-3 ring-surface', i > 0 && '-ms-2.5')} />)}</span>
          <span className="text-muted">{t('hero.pay')}<strong className="font-semibold text-ink">{t('hero.verifiedViews')}</strong>{t('hero.notPromises')}</span>
        </p>
        <h1 id="hero-title" data-in className="h-hero mt-5 max-w-[15em]">{t('hero.turnLongContent')} <br className="max-sm:hidden" />{t('hero.into')}<Stroke>{t('hero.verified')}</Stroke>{t('hero.views')}</h1>
        <p data-in className="mt-6 max-w-[56ch] text-[16px] leading-[1.8] text-muted text-pretty md:text-[18px]">{t('hero.laqtaSaudiAgencyCutsEpisodes')}</p>
        <div data-in className="mt-7 flex flex-wrap justify-center gap-3 max-sm:w-full max-sm:flex-col">
          <TileLink href={'/join/advertiser'} className={phoneWide}>{t('hero.startCampaign')}</TileLink>
          <TileLink v="outline" href={EXAMPLE} className={phoneWide}>{t('hero.seeFullCampaign')}</TileLink>
        </div>
        <ul data-in className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-small text-muted">{facts.map((x) => <li key={x} className="inline-flex items-center gap-1.5"><Icon name="check" size={16} strokeWidth={2.4} className="text-blue-600" />{x}</li>)}</ul>
      </div>
    </section>
  );
}

/* ── The band under the hero ─────────────────────────────────────────────── */
/**
 * Real clips drifting past. Each card is the platform's own preview picture; pressing it plays the clip
 * in its platform's player. The strips lean at the angle of our mark: ten across for every fourteen up (`--cut`).
 */
export function Reel() {
  const { t, section, motion } = useApp();
  const { clips, episode, open } = usePosted();
  const [view, setView] = useState<'clips' | 'episode'>('clips');
  const [held, setHeld] = useState(false);
  const [how, setHow] = useState(false);
  const whole = view === 'episode' ? episode : null;
  const kinds = [t('hero.podcasts'), t('hero.liveStreams'), t('hero.interviews'), t('hero.matches'), t('hero.recipes'), t('hero.trips'), t('hero.deviceReviews')];
  const who = [[t('hero.podcasts'), 'audience'], [t('hero.brands'), 'audience'], [t('hero.publicFigures'), 'audience'], [t('hero.sports'), 'audience']] as const;
  const round = 'grid size-12 place-items-center rounded-full bg-ink/70 text-surface ring-1 ring-surface/30 transition-colors hover:bg-blue-600';
  return (
    <section id="reel" aria-label={t('posted.examples')} className="relative isolate h-[560px] overflow-hidden bg-ink bg-[radial-gradient(70%_120%_at_50%_50%,var(--color-blue-700),transparent)] text-surface [--cut:calc(var(--strip)*0.714)] [--strip:76px] md:h-[clamp(520px,46vw,680px)] md:[--strip:104px]">
      {whole && (
        <button type="button" aria-haspopup="dialog" onClick={() => open(whole.id, [whole])} aria-label={t('hero.watchEpisode', { title: whole.title })} className="group absolute inset-0 grid place-items-center -outline-offset-4">
          <Preview clip={whole} sizes="100vw" eager className="absolute inset-0 size-full" />
          <span className="absolute inset-0 bg-ink/25" />
          <PlayMark className="relative size-18" />
        </button>
      )}
      {/* Hidden, not taken away: drawing every card again is slow on a phone. */}
      <div hidden={whole !== null} className="no-scrollbar absolute inset-0 grid items-center overflow-x-auto [[data-motion=full]_&]:overflow-hidden">
        <div data-held={held || undefined} className="drift flex w-max data-held:[animation-play-state:paused]! [--drift:-50%] rtl:[--drift:50%]" ref={css({ '--drift-time': `${clips.length * 7}s` })}>
          {/* The second round is only there so that the row never runs out. */}
          {(motion === 'full' ? [0, 1] : [0]).map((round) => (
            <ul key={round} inert={round === 1} aria-hidden={round === 1 || undefined} className="flex shrink-0 gap-3 pe-3 md:gap-5 md:pe-5">
              {clips.map((clip, i) => <li key={clip.id}><ReelCard clip={clip} eager={round === 0 && i < 5} open={open} /></li>)}
            </ul>
          ))}
        </div>
      </div>

      {/* What we cut. Real client or press logos can stand here once there are any. */}
      <div className="absolute start-0 top-0 h-(--strip) w-[82%] bg-surface text-ink [clip-path:polygon(0_0,100%_0,calc(100%-var(--cut))_100%,0_100%)] md:w-[58%] rtl:[clip-path:polygon(0_0,100%_0,100%_100%,var(--cut)_100%)]">
        <div className="grid h-full content-center gap-1.5 ps-4 pe-(--cut) md:gap-2 md:ps-[clamp(20px,3.4vw,40px)]">
          <p className="text-micro font-semibold text-muted">{t('hero.clip')}</p>
          <div className="overflow-hidden [mask-image:linear-gradient(to_left,transparent,black_12%,black_88%,transparent)]">
            <div className="drift flex w-max [--drift-time:34s] [--drift:-50%] rtl:[--drift:50%]">
              {[0, 1].map((k) => <ul key={k} aria-hidden={k === 1 || undefined} className="flex shrink-0 items-center">{kinds.map((x) => <li key={x} className="flex items-center font-display text-[18px] leading-none font-bold whitespace-nowrap md:text-[23px]">{x}<span aria-hidden="true" className="mx-4 text-blue-600 md:mx-5">/</span></li>)}</ul>)}
            </div>
          </div>
        </div>
      </div>

      {episode && <div role="group" aria-label={t('hero.whatVideoShows')} className="absolute end-4 top-[calc(var(--strip)+14px)] flex rounded-[13px] bg-ink/70 p-1 ring-1 ring-surface/20 md:end-[clamp(20px,3.4vw,40px)] md:top-7">
        {([['clips', t('hero.clips')], ['episode', t('hero.originalEpisode')]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={cx('min-h-9 rounded-[9px] px-3.5 text-small font-semibold transition-colors', view === k ? 'bg-surface text-ink' : 'text-blue-on hover:text-surface')}>{label}</button>)}
      </div>}

      <div className="absolute start-4 bottom-[calc(var(--strip)+14px)] flex items-center gap-3 md:start-[clamp(20px,3.4vw,40px)] md:bottom-7">
        {motion === 'full' && !whole && <button type="button" onClick={() => setHeld((v) => !v)} aria-label={held ? t('hero.keepMoving') : t('hero.stopMoving')} className={round}><Icon name={held ? 'play' : 'pause'} size={20} /></button>}
      </div>

      {/* On phones one line, so that the clips stay in sight. */}
      <button type="button" aria-haspopup="dialog" onClick={() => startTransition(() => setHow(true))} className="group absolute end-4 bottom-[calc(var(--strip)+14px)] flex min-h-12 items-center gap-2.5 overflow-hidden rounded-card bg-ink py-1.5 ps-1.5 pe-4 text-start shadow-float ring-1 ring-surface/20 md:end-[clamp(20px,3.4vw,40px)] md:bottom-[calc(var(--strip)+24px)] md:grid md:w-[260px] md:gap-0 md:p-0">
        <span className="relative h-[104px] overflow-hidden max-md:hidden"><img src="/media/wide-s.jpg" alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" /></span>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-600 transition-transform duration-200 group-hover:scale-110 md:absolute md:start-1/2 md:top-[104px] md:size-12 md:-translate-x-1/2 md:-translate-y-1/2 rtl:md:translate-x-1/2"><Icon name="play" size={20} /></span>
        <span className="grid gap-0.5 md:px-4 md:pt-7 md:pb-3"><span className="text-small font-semibold md:text-[15px] md:leading-6">{t('hero.howDoesLaqtaWork')}</span><span className="text-micro text-blue-300 max-md:sr-only">{t('hero.sixStepsUnderMinute')}</span></span>
      </button>

      <nav aria-label={t('hero.whoRunCampaigns')} className="absolute end-0 bottom-0 isolate h-(--strip) w-full text-ink md:w-[74%]">
        {/* The slant is on the ground alone: cut on the whole strip, a browser may draw it square, because the list in it scrolls. */}
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-surface [clip-path:polygon(var(--cut)_0,100%_0,100%_100%,0_100%)] rtl:[clip-path:polygon(0_0,calc(100%-var(--cut))_0,100%_100%,0_100%)]" />
        <ul className="no-scrollbar flex h-full items-center gap-x-1 overflow-x-auto ps-[calc(var(--cut)+14px)] pe-4 md:justify-center">
          <li className="pe-3 text-micro font-semibold whitespace-nowrap text-blue-700 md:pe-5 md:text-small">{t('hero.campaigns')}</li>
          {who.map(([label, sub], i) => <li key={label} className={cx('flex items-center', i > 0 && 'border-s border-line')}><A href={section(sub)} className="inline-flex min-h-11 items-center gap-1.5 px-3 font-display text-[18px] font-bold whitespace-nowrap transition-colors hover:text-blue-700 md:px-5 md:text-[21px]">{label}<Icon name="arrow" size={14} className="-rotate-45 text-muted rtl:rotate-45" /></A></li>)}
        </ul>
      </nav>
      <Dialog open={how} onClose={() => setHow(false)} title={t('hero.howDoesLaqtaWork')} wide><div className="-m-5"><Story /></div></Dialog>
    </section>
  );
}

/** Remembered, so that the band's own buttons do not draw every card again. */
const ReelCard = memo(function ReelCard({ clip, eager, open }: { clip: PostedClip; eager: boolean; open: (id: string) => void }) {
  const { t } = useApp();
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => open(clip.id)} aria-label={t('posted.play', { title: clip.title, account: clip.account })} className="group relative block aspect-[9/16] h-[336px] overflow-hidden rounded-stage bg-ink text-start ring-1 ring-surface/20 -outline-offset-4 md:h-[clamp(330px,28.5vw,430px)]">
      <Preview clip={clip} sizes="(width < 48rem) 190px, 264px" eager={eager} className="absolute inset-0 size-full" />
      {/* On phones the band's buttons lie over the foot of the cards, so the name stands above them. */}
      <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-linear-to-t from-ink to-transparent max-md:via-ink/90 max-md:via-60% px-3.5 pt-12 pb-10 text-small font-semibold md:pb-3.5"><PlatformIcon name={clip.platform} size={16} className="shrink-0" /><bdi className="line-clamp-2 min-w-0 leading-snug">{clip.account}</bdi></span>
      <span className={cx('absolute inset-0 grid place-items-center', BELOW_CAPTIONS)}><PlayMark className="size-12" /></span>
    </button>
  );
});
