'use client';

import { getImageProps } from 'next/image';
import { createContext, startTransition, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { playerOrder, readPlayerNews, type PostedClip } from '@/lib/site/clip-player';
import { useApp } from './app';
import { FORMAT, PLATFORM } from './data';
import { Icon, PlatformIcon } from './icons';
import { cx, Dialog, IconButton } from './kit';

/*
 * Real published clips, shown as examples of short clips. The list is content/homepage-clips.ts.
 * Before a visitor presses play there is only the platform's preview picture; the press loads the
 * platform's own player. The creator's name and a link to the post always stand beside it.
 */

type Open = (id: string, list?: readonly PostedClip[]) => void;
const Ctx = createContext<{ clips: readonly PostedClip[]; episode: PostedClip | null; open: Open }>({ clips: [], episode: null, open: () => {} });
export const usePosted = () => useContext(Ctx);

/** How long an official player may stay silent before the link to the platform is offered beside it. */
const PATIENCE = 9000;

/** The preview picture the platform offers. When there is none, or it does not load, the platform's mark on our own ground. */
export function Preview({ clip, sizes, className = '', eager = false }: { clip: PostedClip; /** The width it is shown at, so that a small file is asked for. */ sizes: string; className?: string; eager?: boolean }) {
  const [at, setAt] = useState(0);
  const src = clip.previews[at];
  // A picture can fail before the page wakes up, when nobody is listening yet.
  const check = useCallback((el: HTMLImageElement | null) => { if (el?.complete && !el.naturalWidth) setAt((n) => n + 1); }, []);
  if (!src) return <span className={cx('grid place-items-center bg-linear-to-b from-blue-600 to-blue-700 text-surface', className)}><PlatformIcon name={clip.platform} size={30} className="mb-[70%] opacity-80" /></span>;
  const size = clip.wide ? { width: 1280, height: 720 } : { width: 384, height: 683 };
  // Its inline style is left out: the pages allow no style attribute in what the server sends.
  const { src: file, srcSet } = getImageProps({ src, alt: '', ...size, sizes }).props;
  return <img key={src} ref={check} src={file} srcSet={srcSet} sizes={sizes} alt="" {...size} draggable={false} decoding="async" loading={eager ? 'eager' : 'lazy'} onError={() => setAt((n) => n + 1)} className={cx('object-cover', className)} />;
}

/* `relative`: the words for screen readers inside must not stretch a row that scrolls sideways. */
const plate = 'relative inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-surface px-3.5 text-small font-semibold text-ink shadow-float transition-colors hover:text-blue-700';
function WatchThere({ clip, className = '' }: { clip: PostedClip; className?: string }) {
  const { t } = useApp();
  return <a href={clip.url} target="_blank" rel="noopener noreferrer" className={cx(plate, className)}><PlatformIcon name={clip.platform} size={16} />{t('posted.watchThere')}<span className="sr-only">{t('posted.newTab', { title: clip.title })}</span></a>;
}

/** Whose clip it is and where it was posted. The platform's name opens the post itself. */
export function Credit({ clip, className = '' }: { clip: PostedClip; className?: string }) {
  const { t } = useApp();
  return (
    <p className={cx('flex min-h-13 items-center justify-between gap-2', className)}>
      <bdi className="line-clamp-2 min-w-0 font-display text-[17px] leading-tight font-bold md:text-[18px]">{clip.account}</bdi>
      <a href={clip.url} target="_blank" rel="noopener noreferrer" draggable={false} className="relative inline-flex min-h-11 shrink-0 items-center gap-1.5 text-micro text-muted transition-colors hover:text-blue-700 md:text-[13px]"><PlatformIcon name={clip.platform} size={14} />{t(PLATFORM[clip.platform])}<Icon name="external" size={13} /><span className="sr-only">{t('posted.newTab', { title: clip.title })}</span></a>
    </p>
  );
}

/**
 * One clip at its card's size. Pressing play loads the platform's official player in the picture's
 * place; nothing of ours lies over it while it runs. A clip that may not be embedded, or whose
 * player reports a failure, offers its post on the platform instead.
 */
export function PostedPlayer({ clip, active = true, auto = false, sizes, className = '', rounded = 'rounded-card', eager = false }: {
  clip: PostedClip; /** Losing its turn puts the picture back. */ active?: boolean; /** The visitor has already pressed play, on the card that opened this. */ auto?: boolean; sizes: string; className?: string; rounded?: string; eager?: boolean;
}) {
  const { t } = useApp();
  const [on, setOn] = useState(auto);
  const [failed, setFailed] = useState(false);
  const running = on && active && !failed && clip.player !== null;
  // Losing its turn forgets the press.
  const [was, setWas] = useState(active);
  if (was !== active) { setWas(active); if (!active) setOn(false); }
  return (
    <div className={cx('relative isolate overflow-hidden bg-ink text-surface', rounded, className)}>
      <Preview clip={clip} sizes={sizes} eager={eager} className="absolute inset-0 size-full" />
      {running && clip.player ? <Running clip={clip} player={clip.player} own={!auto} onEnd={() => setOn(false)} onFail={() => setFailed(true)} />
        : clip.player && !failed ? (
          <button type="button" onClick={() => setOn(true)} aria-label={t('posted.play', { title: clip.title, account: clip.account })} className={cx('group absolute inset-0 grid place-items-center -outline-offset-4', !clip.wide && BELOW_CAPTIONS)}>
            <PlayMark />
          </button>
        ) : (
          <div className="absolute inset-0 grid content-center justify-items-center gap-3 bg-ink/55 p-3 text-center">
            {failed && <p role="status" className="text-small font-semibold">{t('posted.failed')}</p>}
            <WatchThere clip={clip} />
          </div>
        )}
    </div>
  );
}

/** Lowers a play mark a little under the middle of an upright picture, where most clips write their first words. */
export const BELOW_CAPTIONS = 'pt-[64%]';

export function PlayMark({ className = 'size-14' }: { className?: string }) {
  return <span className={cx('grid place-items-center rounded-full bg-surface text-blue-700 shadow-float transition-transform duration-200 group-hover:scale-110', className)}><Icon name="play" className="size-[46%]" /></span>;
}

function Running({ clip, player, own, onEnd, onFail }: { clip: PostedClip; player: string; /** The press was on this very picture, so the keyboard follows it into the player. */ own: boolean; onEnd: () => void; onFail: () => void }) {
  const { t } = useApp();
  const id = useId();
  const frame = useRef<HTMLIFrameElement>(null);
  const [shown, setShown] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const say = useRef({ onEnd, onFail });
  useEffect(() => { say.current = { onEnd, onFail }; });
  const { platform } = clip;

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const { origin } = new URL(player);
    const send = (order: 'listen' | 'play' | 'pause') => { const message = playerOrder(platform, order); if (message !== null) el.contentWindow?.postMessage(message, origin); };
    let alive = false;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== el.contentWindow || event.origin !== origin) return;
      const news = readPlayerNews(platform, event.data);
      if (!news) return;
      if (!alive) {
        alive = true;
        clearInterval(calling);
        setQuiet(false);
        send('play'); // a phone may have refused to start by itself
      }
      if (news === 'failed') say.current.onFail();
      if (news === 'ended') say.current.onEnd();
    };
    // YouTube's player speaks only once it has been spoken to.
    const calling = setInterval(() => send('listen'), 400);
    const patience = setTimeout(() => { if (!alive) setQuiet(true); }, PATIENCE);
    // One sound at a time: another clip, a dialog above it, or scrolling away.
    const inside = !!el.closest('dialog');
    const onOther = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) say.current.onEnd(); };
    const onModal = (event: Event) => { if (!inside && (event as CustomEvent<boolean>).detail) send('pause'); };
    const seen = new IntersectionObserver(([entry]) => { if (alive && entry && !entry.isIntersecting) send('pause'); });
    seen.observe(el);
    dispatchEvent(new CustomEvent('laqta-play', { detail: id }));
    addEventListener('message', onMessage);
    addEventListener('laqta-play', onOther);
    addEventListener('laqta-modal', onModal);
    if (own) el.focus({ preventScroll: true });
    return () => {
      clearInterval(calling);
      clearTimeout(patience);
      seen.disconnect();
      removeEventListener('message', onMessage);
      removeEventListener('laqta-play', onOther);
      removeEventListener('laqta-modal', onModal);
    };
  }, [player, platform, id, own]);

  return (
    <>
      {!shown && <span className="absolute inset-0 grid place-items-center bg-ink/40"><span role="status" className="size-12 animate-spin rounded-full border-4 border-surface/30 border-t-surface motion-reduce:animate-none"><span className="sr-only">{t('posted.loading')}</span></span></span>}
      <iframe
        ref={frame} src={platform === 'youtube' ? `${player}&origin=${encodeURIComponent(location.origin)}` : player} title={t('posted.player', { title: clip.title, account: clip.account })}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={() => setShown(true)}
        className={cx('absolute inset-0 size-full border-0 transition-opacity duration-200', !shown && 'opacity-0')}
      />
      {quiet && <span className="absolute inset-x-3 bottom-3 grid"><WatchThere clip={clip} /></span>}
    </>
  );
}

/** Gives the page its clips, and one dialog that plays any of them. */
export function PostedProvider({ clips, episode, children }: { clips: readonly PostedClip[]; episode: PostedClip | null; children: ReactNode }) {
  const { t, dir } = useApp();
  const [now, setNow] = useState<{ id: string; list: readonly PostedClip[] } | null>(null);
  const open = useCallback<Open>((id, list = clips) => startTransition(() => setNow({ id, list })), [clips]);
  const value = useMemo(() => ({ clips, episode, open }), [clips, episode, open]);
  const at = now ? now.list.findIndex((clip) => clip.id === now.id) : -1;
  const clip = now?.list[at];
  // As transitions, because taking a platform's player away is slow on a phone, and the press should answer first.
  const close = () => startTransition(() => setNow(null));
  const step = (d: number) => startTransition(() => setNow((v) => { const next = v && v.list[(v.list.findIndex((c) => c.id === v.id) + d + v.list.length) % v.list.length]; return v && next ? { ...v, id: next.id } : v; }));
  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={!!clip} onClose={close} title={clip?.wide ? t('posted.fullEpisode') : t('posted.examples')} wide>
        {clip && now && (
          <div className={cx('grid gap-5', !clip.wide && 'md:grid-cols-[minmax(0,320px)_1fr]')} onKeyDown={(e) => { if (now.list.length < 2) return; if (e.key === 'ArrowRight') step(dir === 'rtl' ? -1 : 1); if (e.key === 'ArrowLeft') step(dir === 'rtl' ? 1 : -1); }}>
            <PostedPlayer key={clip.id} clip={clip} auto eager sizes={clip.wide ? '(width < 48rem) 100vw, 860px' : '320px'} className={cx('mx-auto w-full', clip.wide ? 'aspect-video' : 'aspect-[9/16] max-w-[270px] md:max-w-none')} />
            <div className="grid content-start gap-4">
              {/* The steps stand right under the player on a phone, so that moving on does not scroll it away. */}
              <div className="flex min-h-11 items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-small text-muted"><PlatformIcon name={clip.platform} size={16} />{t(clip.wide ? PLATFORM[clip.platform] : FORMAT[clip.platform])}</p>
                {now.list.length > 1 && <div className="flex items-center gap-1"><span className="fig me-2 text-small text-muted">{at + 1} / {now.list.length}</span><IconButton icon="next" label={t('posted.previous')} className="[&_svg]:rotate-180 ring-1 ring-line" onClick={() => step(-1)} /><IconButton icon="next" label={t('posted.next')} className="ring-1 ring-line" onClick={() => step(1)} /></div>}
              </div>
              <h3 lang="ar" dir="auto" className="h-item text-balance">{clip.title}</h3>
              <p className="border-t border-line-soft pt-4 text-small text-muted">{t.rich('posted.postedBy', { account: () => <bdi className="font-semibold text-ink">{clip.account}</bdi>, platform: t(PLATFORM[clip.platform]) })}</p>
              <WatchThere clip={clip} className="justify-self-start shadow-none! ring-1 ring-line" />
              <p className="flex gap-2 text-micro text-muted"><Icon name="info" size={15} className="mt-0.5" />{t('posted.notOurs')}</p>
            </div>
          </div>
        )}
      </Dialog>
    </Ctx.Provider>
  );
}
