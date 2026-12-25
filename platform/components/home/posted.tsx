'use client';

import { getImageProps } from 'next/image';
import { createContext, startTransition, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ClipCategory, ClipPlatform } from '@/content/homepage-clips';
import { playerAddress, playerOrder, readPlayerNews, startsByItself, startsSilent, type PlayerOrder, type PostedClip } from '@/lib/site/clip-player';
import { useApp, type HomeKey } from './app';
import { FORMAT, PLATFORM } from './data';
import { Icon, PlatformIcon } from './icons';
import { cx, Dialog, IconButton } from './kit';

/*
 * Real published clips, shown as examples of short clips. The list is content/homepage-clips.ts.
 * Until a clip plays there is only its platform's preview picture; a press, or the clip's turn to
 * play by itself without sound, loads the platform's own player. The creator's name and a link to
 * the post always stand beside it.
 */

type Open = (id: string, list?: readonly PostedClip[]) => void;
const Ctx = createContext<{ clips: readonly PostedClip[]; original: PostedClip | null; open: Open }>({ clips: [], original: null, open: () => {} });
export const usePosted = () => useContext(Ctx);

/** What kind of content a clip is an example of. */
export const FIELD: Record<ClipCategory, HomeKey> = {
  streaming: 'fields.streaming', gaming: 'fields.gaming', entertainment: 'fields.entertainment', challenges: 'fields.challenges', food: 'fields.food',
  sports: 'fields.sports', cars: 'fields.cars', tech: 'fields.tech', travel: 'fields.travel', fashion: 'fields.fashion', business: 'fields.business',
  podcast: 'fields.podcast', brands: 'fields.brands',
};

/** How long an official player may stay silent before the link to the platform is offered beside it. */
const PATIENCE = 9000;

/* ── Playing by itself ─────────────────────────────────────────────────── */
/** Platforms that have said they play nothing more on this site for now, and clips whose player failed. Until the next visit, only a press asks them again. */
const refusing = new Set<ClipPlatform>(), failing = new Set<string>();
export const maySelfStart = (clip: PostedClip) => startsByItself(clip) && !refusing.has(clip.platform) && !failing.has(clip.id);
export const notAgain = (clip: PostedClip, why: 'failed' | 'refused') => { if (why === 'refused') refusing.add(clip.platform); else failing.add(clip.id); };

/**
 * Whether clips may start by themselves, always without sound: once the page itself has finished
 * loading, and never for a visitor who asked for less motion or for less data.
 */
export function useSelfPlay(): boolean {
  const { motion } = useApp();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const line = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (line?.saveData || line?.effectiveType?.includes('2g')) return;
    let timer = 0;
    const loaded = () => { timer = window.setTimeout(() => setReady(true), 900); };
    if (document.readyState === 'complete') loaded();
    else addEventListener('load', loaded, { once: true });
    return () => { clearTimeout(timer); removeEventListener('load', loaded); };
  }, []);
  return ready && motion === 'full';
}

/** The preview picture the platform offers. When there is none, or it does not load, the platform's mark on our own ground. */
export function Preview({ clip, sizes, className = '', eager = false }: { clip: PostedClip; /** The width it is shown at, so that a small file is asked for. */ sizes: string; className?: string; eager?: boolean }) {
  const [at, setAt] = useState(0);
  const src = clip.previews[at];
  // A picture can fail before the page wakes up, when nobody is listening yet.
  const check = useCallback((el: HTMLImageElement | null) => { if (el?.complete && !el.naturalWidth) setAt((n) => n + 1); }, []);
  if (!src) return <span className={cx('grid place-items-center bg-linear-to-b from-blue-600 to-blue-700 text-surface', className)}><PlatformIcon name={clip.platform} size={30} className="mb-[70%] opacity-80" /></span>;
  const size = clip.wide ? { width: 1280, height: 720 } : { width: 384, height: 683 };
  // Its inline style is left out: the pages allow no style attribute in what the server sends.
  const { src: file, srcSet: every = '' } = getImageProps({ src, alt: '', ...size, sizes }).props;
  // The platforms' addresses are long and repeated for every width, so an upright card names only the widths it can use.
  const srcSet = clip.wide ? every : every.split(', ').filter((one) => { const width = parseInt(one.slice(one.lastIndexOf(' ') + 1), 10); return width >= 128 && width <= 640; }).join(', ');
  return <img key={src} ref={check} src={file} srcSet={srcSet} sizes={sizes} alt="" {...size} draggable={false} decoding="async" loading={eager ? 'eager' : 'lazy'} onError={() => setAt((n) => n + 1)} className={cx('object-cover', className)} />;
}

/* `relative`: the words for screen readers inside must not stretch a row that scrolls sideways. */
const plate = 'relative inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-surface px-3.5 text-small font-semibold text-ink shadow-float transition-colors hover:text-blue-700';
function WatchThere({ clip, className = '' }: { clip: PostedClip; className?: string }) {
  const { t } = useApp();
  return <a href={clip.url} target="_blank" rel="noopener noreferrer" className={cx(plate, className)}><PlatformIcon name={clip.platform} size={16} />{t('posted.watchThere')}<span className="sr-only">{t('posted.newTab', { title: clip.title })}</span></a>;
}

/** What kind of clip it is, whose, and where it was posted. The platform's name opens the post itself. */
export function Credit({ clip, children, className = '' }: { clip: PostedClip; /** A control of the player above, which may not lie over it. */ children?: ReactNode; className?: string }) {
  const { t } = useApp();
  return (
    <div className={cx('flex min-h-15 items-center justify-between gap-1.5', className)}>
      <p className="grid min-w-0 gap-0.5"><span className="text-micro font-semibold text-blue-700">{t(FIELD[clip.category])}</span><span className="truncate font-display text-[17px] leading-tight font-bold md:text-[18px]"><bdi>{clip.creator}</bdi></span></p>
      <span className="flex shrink-0 items-center gap-1">
        {children}
        <a href={clip.url} target="_blank" rel="noopener noreferrer" draggable={false} className="relative inline-flex min-h-11 shrink-0 items-center gap-1.5 text-micro text-muted transition-colors hover:text-blue-700 md:text-[13px]"><PlatformIcon name={clip.platform} size={14} />{t(PLATFORM[clip.platform])}<Icon name="external" size={13} /><span className="sr-only">{t('posted.newTab', { title: clip.title })}</span></a>
      </span>
    </div>
  );
}

/**
 * One clip at its card's size. A press loads the platform's official player in the picture's place;
 * with `self` it is loaded without sound when the clip's turn comes. Nothing of ours lies over it
 * while it runs. A clip that may not be embedded, or whose player reports a failure, offers its post
 * on the platform instead; one that fails before anybody pressed simply keeps its picture.
 */
export function PostedPlayer({ clip, active = true, auto = false, self = false, loud = false, onSelf, sizes, className = '', rounded = 'rounded-card', eager = false }: {
  clip: PostedClip; /** Losing its turn puts the picture back. */ active?: boolean; /** The visitor has already pressed play, on the card that opened this. */ auto?: boolean;
  /** It may start by itself, without sound. */ self?: boolean; /** The visitor asked for the sound of a clip that started by itself. */ loud?: boolean; /** Tells when it runs by itself. */ onSelf?: (running: boolean) => void;
  sizes: string; className?: string; rounded?: string; eager?: boolean;
}) {
  const { t } = useApp();
  const [on, setOn] = useState(auto);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false); // the muted player has a moving picture
  const pressed = on && active && !failed && clip.embeds;
  const muted = !pressed && self && active && !failed && maySelfStart(clip);
  // Losing its turn forgets the press.
  const [was, setWas] = useState(active);
  if (was !== active) { setWas(active); if (!active) setOn(false); }
  const tell = useRef(onSelf);
  useEffect(() => { tell.current = onSelf; });
  const runs = muted && shown;
  useEffect(() => { tell.current?.(runs); }, [runs]);
  return (
    <div className={cx('relative isolate overflow-hidden text-surface', pressed && clip.platform === 'instagram' ? 'bg-surface' : 'bg-ink', rounded, className)}>
      <Preview clip={clip} sizes={sizes} eager={eager} className="absolute inset-0 size-full" />
      {pressed ? <Running clip={clip} own={!auto} onEnd={() => setOn(false)} onFail={() => setFailed(true)} />
        : clip.embeds && !failed ? !runs && (
          <button type="button" onClick={() => setOn(true)} aria-label={t('posted.play', { title: clip.title, account: clip.creator })} className={cx('group absolute inset-0 grid place-items-center -outline-offset-4', !clip.wide && BELOW_CAPTIONS)}>
            <PlayMark />
          </button>
        ) : (
          <div className="absolute inset-0 grid content-center justify-items-center gap-3 bg-ink/55 p-3 text-center">
            {failed && <p role="status" className="text-small font-semibold">{t('posted.failed')}</p>}
            <WatchThere clip={clip} />
          </div>
        )}
      {muted && <Muted clip={clip} loud={loud} shown={shown} onShown={setShown} />}
    </div>
  );
}

/** Lowers a play mark a little under the middle of an upright picture, where most clips write their first words. */
export const BELOW_CAPTIONS = 'pt-[64%]';

export function PlayMark({ className = 'size-14' }: { className?: string }) {
  return <span className={cx('grid place-items-center rounded-full bg-surface text-blue-700 shadow-float transition-[transform,opacity] duration-200 group-hover:scale-110', className)}><Icon name="play" className="size-[46%]" /></span>;
}

/** Permissions of an official player. Its own page address is told to no platform beyond our origin. */
const FRAME = { allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share', allowFullScreen: true, referrerPolicy: 'strict-origin-when-cross-origin' } as const;
const withOrigin = (clip: PostedClip, address: string) => (clip.platform === 'youtube' ? `${address}&origin=${encodeURIComponent(location.origin)}` : address);

/** Speaks with one official player: what it says, and what it is asked. */
function connect(clip: PostedClip, frame: HTMLIFrameElement, onNews: (news: NonNullable<ReturnType<typeof readPlayerNews>>) => void) {
  const { origin } = new URL(frame.src);
  const post = (order: PlayerOrder) => { const message = playerOrder(clip.platform, order); if (message !== null) frame.contentWindow?.postMessage(message, origin); };
  let alive = false, raised = -Infinity;
  const send = (order: PlayerOrder) => { if (order === 'unMute') raised = performance.now(); post(order); };
  // YouTube's player speaks only once it has been spoken to.
  const calling = setInterval(() => send('listen'), 400);
  const onMessage = (event: MessageEvent) => {
    if (event.source !== frame.contentWindow || event.origin !== origin) return;
    const news = readPlayerNews(clip.platform, event.data);
    if (!news) return;
    if (!alive) { alive = true; clearInterval(calling); }
    // Some browsers stop a clip rather than let a page give it sound. It goes on without; its own sound button works.
    if (news === 'paused' && performance.now() - raised < 1500) { raised = -Infinity; post('mute'); post('play'); return; }
    onNews(news);
  };
  addEventListener('message', onMessage);
  return { send, close: () => { clearInterval(calling); removeEventListener('message', onMessage); } };
}

/**
 * A clip that plays by itself without sound while most of it is on screen, over its picture. It appears only
 * once it really moves; until then, and if it never does, the picture with its play button stays.
 */
function Muted({ clip, loud, shown, onShown }: { clip: PostedClip; loud: boolean; shown: boolean; onShown: (shown: boolean) => void }) {
  const { t } = useApp();
  const id = useId();
  const frame = useRef<HTMLIFrameElement>(null);
  const [gone, setGone] = useState(false);
  const say = useRef(onShown);
  useEffect(() => { say.current = onShown; });
  const line = useRef<((order: PlayerOrder) => void) | null>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el || gone) return;
    let playing = false, seen = false, behind = false, first = true;
    const giveUp = (why: 'failed' | 'refused') => { notAgain(clip, why); setGone(true); };
    const { send, close } = connect(clip, el, (news) => {
      if (news === 'failed' || news === 'refused') return giveUp(news);
      if (first) { first = false; follow(); }
      if (news === 'playing' && !playing) { playing = true; say.current(true); }
    });
    line.current = send;
    const follow = () => { if (!first) send(seen && !behind ? 'play' : 'pause'); };
    const watch = new IntersectionObserver(([entry]) => { seen = (entry?.intersectionRatio ?? 0) > 0.5; follow(); }, { threshold: [0, 0.5, 0.6] });
    watch.observe(el);
    const patience = setTimeout(() => { if (!playing) giveUp('failed'); }, PATIENCE);
    const onModal = (event: Event) => { behind = (event as CustomEvent<boolean>).detail; follow(); };
    const onOther = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) send('mute'); };
    addEventListener('laqta-modal', onModal);
    addEventListener('laqta-play', onOther);
    return () => {
      close();
      watch.disconnect();
      clearTimeout(patience);
      removeEventListener('laqta-modal', onModal);
      removeEventListener('laqta-play', onOther);
      line.current = null;
      say.current(false);
    };
  }, [clip, id, gone]);

  useEffect(() => {
    if (loud) dispatchEvent(new CustomEvent('laqta-play', { detail: id }));
    line.current?.(loud ? 'unMute' : 'mute');
  }, [loud, id, shown]);

  if (gone) return null;
  return <iframe ref={frame} src={withOrigin(clip, playerAddress(clip, 'muted'))} title={t('posted.player', { title: clip.title, account: clip.creator })} {...FRAME} inert={!shown} className={cx('absolute inset-0 size-full border-0 transition-opacity duration-300', !shown && 'pointer-events-none opacity-0')} />;
}

function Running({ clip, own, onEnd, onFail }: { clip: PostedClip; /** The press was on this very picture, so the keyboard follows it into the player. */ own: boolean; onEnd: () => void; onFail: () => void }) {
  const { t } = useApp();
  const id = useId();
  const frame = useRef<HTMLIFrameElement>(null);
  const [shown, setShown] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const say = useRef({ onEnd, onFail });
  useEffect(() => { say.current = { onEnd, onFail }; });
  // Instagram's player tells the page nothing and takes no orders, so it is taken away where another would be paused.
  const mutual = clip.platform !== 'instagram';

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let alive = false, sound = false;
    const { send, close } = connect(clip, el, (news) => {
      if (!alive) {
        alive = true;
        setQuiet(false);
        send('play'); // a phone may have refused to start by itself
      }
      if (news === 'playing' && !sound) { sound = true; if (startsSilent(clip)) send('unMute'); }
      if (news === 'failed' || news === 'refused') say.current.onFail();
      if (news === 'ended') say.current.onEnd();
    });
    const pause = () => { if (mutual) send('pause'); else say.current.onEnd(); };
    const patience = setTimeout(() => { if (!alive && mutual) setQuiet(true); }, PATIENCE);
    // One sound at a time: another clip, a dialog above it, or scrolling away.
    const inside = !!el.closest('dialog');
    const onOther = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) say.current.onEnd(); };
    const onModal = (event: Event) => { if (!inside && (event as CustomEvent<boolean>).detail) pause(); };
    let met = false;
    const seen = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) met = true; else if (met && (alive || !mutual)) pause(); });
    seen.observe(el);
    dispatchEvent(new CustomEvent('laqta-play', { detail: id }));
    addEventListener('laqta-play', onOther);
    addEventListener('laqta-modal', onModal);
    if (own) el.focus({ preventScroll: true });
    return () => {
      close();
      clearTimeout(patience);
      seen.disconnect();
      removeEventListener('laqta-play', onOther);
      removeEventListener('laqta-modal', onModal);
    };
  }, [clip, id, own, mutual]);

  return (
    <>
      {!shown && <span className="absolute inset-0 grid place-items-center bg-ink/40"><span role="status" className="size-12 animate-spin rounded-full border-4 border-surface/30 border-t-surface motion-reduce:animate-none"><span className="sr-only">{t('posted.loading')}</span></span></span>}
      <iframe
        ref={frame} src={withOrigin(clip, playerAddress(clip, 'sound'))} title={t('posted.player', { title: clip.title, account: clip.creator })} {...FRAME} onLoad={() => setShown(true)}
        className={cx('absolute inset-0 size-full border-0 transition-opacity duration-200', !shown && 'opacity-0', !mutual && 'bg-surface')}
      />
      {quiet && <span className="absolute inset-x-3 bottom-3 grid"><WatchThere clip={clip} /></span>}
    </>
  );
}

/** Gives the page its clips, and one dialog that plays any of them. */
export function PostedProvider({ clips, original, children }: { clips: readonly PostedClip[]; original: PostedClip | null; children: ReactNode }) {
  const { t, dir } = useApp();
  const [now, setNow] = useState<{ id: string; list: readonly PostedClip[] } | null>(null);
  const open = useCallback<Open>((id, list = clips) => startTransition(() => setNow({ id, list })), [clips]);
  const value = useMemo(() => ({ clips, original, open }), [clips, original, open]);
  const at = now ? now.list.findIndex((clip) => clip.id === now.id) : -1;
  const clip = now?.list[at];
  // As transitions, because taking a platform's player away is slow on a phone, and the press should answer first.
  const close = () => startTransition(() => setNow(null));
  const step = (d: number) => startTransition(() => setNow((v) => { const next = v && v.list[(v.list.findIndex((c) => c.id === v.id) + d + v.list.length) % v.list.length]; return v && next ? { ...v, id: next.id } : v; }));
  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={!!clip} onClose={close} title={clip?.wide ? t('posted.original') : t('posted.examples')} wide>
        {clip && now && (
          <div className={cx('grid gap-5', !clip.wide && 'md:grid-cols-[minmax(0,320px)_1fr]')} onKeyDown={(e) => { if (now.list.length < 2) return; if (e.key === 'ArrowRight') step(dir === 'rtl' ? -1 : 1); if (e.key === 'ArrowLeft') step(dir === 'rtl' ? 1 : -1); }}>
            <PostedPlayer key={clip.id} clip={clip} auto eager sizes={clip.wide ? '(width < 48rem) 100vw, 860px' : '320px'} className={cx('mx-auto w-full', clip.wide ? 'aspect-video' : 'aspect-[9/16] max-w-[270px] md:max-w-none', clip.platform === 'instagram' && 'ring-1 ring-line')} />
            <div className="grid content-start gap-4">
              {/* The steps stand right under the player on a phone, so that moving on does not scroll it away. */}
              <div className="flex min-h-11 items-center justify-between gap-3">
                <p className="inline-flex flex-wrap items-center gap-x-2 text-small text-muted"><span className="font-semibold text-blue-700">{t(FIELD[clip.category])}</span><PlatformIcon name={clip.platform} size={16} />{t(clip.wide ? PLATFORM[clip.platform] : FORMAT[clip.platform])}</p>
                {now.list.length > 1 && <div className="flex items-center gap-1"><span className="fig me-2 text-small text-muted">{at + 1} / {now.list.length}</span><IconButton icon="next" label={t('posted.previous')} className="[&_svg]:rotate-180 ring-1 ring-line" onClick={() => step(-1)} /><IconButton icon="next" label={t('posted.next')} className="ring-1 ring-line" onClick={() => step(1)} /></div>}
              </div>
              <h3 dir="auto" className="h-item text-balance">{clip.title}</h3>
              <p className="border-t border-line-soft pt-4 text-small text-muted">{t.rich('posted.postedBy', { account: () => <><bdi className="font-semibold text-ink">{clip.creator}</bdi> <bdi>(@{clip.handle})</bdi></>, platform: t(PLATFORM[clip.platform]) })}</p>
              {clip.platform === 'instagram' && clip.embeds && <p className="text-small text-muted">{t('posted.tapInside')}</p>}
              <div className="flex flex-wrap gap-2">
                <WatchThere clip={clip} className="shadow-none! ring-1 ring-line" />
                {clip.source && <a href={clip.source} target="_blank" rel="noopener noreferrer" className={cx(plate, 'shadow-none! ring-1 ring-line')}><Icon name="external" size={16} />{t('posted.source')}<span className="sr-only">{t('posted.newTab', { title: clip.title })}</span></a>}
              </div>
              <p className="flex gap-2 text-micro text-muted"><Icon name="info" size={15} className="mt-0.5" />{t('posted.notOurs')}</p>
            </div>
          </div>
        )}
      </Dialog>
    </Ctx.Provider>
  );
}
