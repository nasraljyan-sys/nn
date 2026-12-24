import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import type { MediaKey } from '@/data/demo';
import { Icon } from '@/ui/icons';
import { cx } from '@/ui/kit';

/** Files live in public/media: <key>.mp4 (muted by default, sound on request) and <key>.jpg. */
export type FileKey = MediaKey | 'wide' | 'wideraw' | 'reel' | 'reel-phone';
export const poster = (k: FileKey) => `./media/${k}.jpg`;
export const file = (k: FileKey) => `./media/${k}.mp4`;

/* One sound switch for the whole page. Off until the person turns it on. */
let soundOn = false;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function setSound(on: boolean) { soundOn = on; listeners.forEach((f) => f()); }
export function useSound() { return useSyncExternalStore(subscribe, () => soundOn, () => false); }

export type PlayState = 'idle' | 'playing' | 'paused' | 'blocked' | 'error';

/**
 * Plays one approved video file.
 * - Only one player on the page runs at a time.
 * - `active` asks for muted autoplay while at least half of the player (or the given `share`) is on screen; it pauses
 *   on leaving. Under calm or reduced motion nothing starts by itself.
 * - The file is not requested before it is needed. If the browser refuses autoplay, or the file
 *   fails, the poster stays and a clear button takes over.
 */
export function useClipVideo({ media, active = false, loop = true, share = 0.5, onEnded }: { media: FileKey; active?: boolean; loop?: boolean; /** How much of it must be on screen to play. */ share?: number; onEnded?: () => void }) {
  const { motion } = useApp();
  const id = useId();
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<PlayState>('idle');
  const [wanted, setWanted] = useState(false); // a person pressed play
  const [held, setHeld] = useState(false); // a person pressed pause
  const [yielded, setYielded] = useState(false); // another clip took over
  const [press, setPress] = useState(0); // each press of play is a new request, also after the end
  const [inView, setInView] = useState(false);
  const [load, setLoad] = useState(false);
  const [modal, setModal] = useState(false);
  const sound = useSound();
  const auto = active && motion === 'full' && !held && !yielded;
  const run = inView && !modal && (auto || wanted);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { const seen = !!e && e.isIntersecting && e.intersectionRatio >= share; setInView(seen); if (!seen) setYielded(false); }, { threshold: [0, share, 0.75] });
    io.observe(el);
    return () => io.disconnect();
  }, [share]);
  useEffect(() => { if (!active) { setHeld(false); setWanted(false); setYielded(false); } }, [active]);
  useEffect(() => {
    const inside = !!ref.current?.closest('[role="dialog"]');
    const onOther = (e: Event) => { if ((e as CustomEvent<string>).detail === id) return;
      const el = ref.current;
      // Only a clip that was running gives way. One waiting off screen keeps its own turn.
      if (el && !el.paused) { el.pause(); setYielded(true); }
      setWanted(false);
    };
    const onModal = (e: Event) => { if (!inside) setModal((e as CustomEvent<boolean>).detail); };
    addEventListener('laqta-play', onOther);
    addEventListener('laqta-modal', onModal);
    return () => { removeEventListener('laqta-play', onOther); removeEventListener('laqta-modal', onModal); };
  }, [id]);
  useEffect(() => { if (run) setLoad(true); }, [run]);
  useEffect(() => { if (ref.current) ref.current.muted = !sound; }, [sound, load]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !load) return;
    if (!run) { el.pause(); return; }
    let live = true;
    dispatchEvent(new CustomEvent('laqta-play', { detail: id }));
    el.muted = !sound;
    if (el.error) el.load(); // a press after a failure asks for the file again
    el.play().catch(async (err: DOMException) => {
      if (!live || err.name === 'AbortError') return;
      // Sound may be what the browser refused: try once more, muted.
      if (!el.muted) { el.muted = true; setSound(false); try { await el.play(); return; } catch { /* falls through */ } }
      if (live) setState(el.error || err.name === 'NotSupportedError' ? 'error' : 'blocked');
    });
    return () => { live = false; };
    // `sound` is applied above without restarting playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, load, media, id, press]);

  const toggle = useCallback(() => {
    const el = ref.current;
    if (el && !el.paused) { setHeld(true); setWanted(false); }
    else { setHeld(false); setYielded(false); setWanted(true); setLoad(true); setPress((n) => n + 1); if (el && el.ended) el.currentTime = 0; }
  }, []);
  const props = {
    ref, src: load ? file(media) : undefined, poster: poster(media), playsInline: true, muted: !sound, loop, preload: 'none' as const, disablePictureInPicture: true,
    onPlaying: () => setState('playing'), onPause: () => setState((s) => (s === 'blocked' || s === 'error' ? s : 'paused')),
    onError: () => { if (load) setState('error'); }, onEnded,
  };
  return { ref, props, state, playing: state === 'playing', toggle, sound };
}

export function SoundButton({ className = '', size = 18 }: { className?: string; size?: number }) {
  const { t } = useApp();
  const on = useSound();
  return (
    <button type="button" aria-pressed={on} onClick={(e) => { e.stopPropagation(); setSound(!on); }} aria-label={on ? t('اكتم الصوت', 'Mute') : t('شغّل الصوت', 'Turn sound on')}
      className={cx('grid size-11 place-items-center rounded-full bg-ink/55 text-surface backdrop-blur-sm transition-colors hover:bg-ink/80', className)}>
      <Icon name={on ? 'sound' : 'mute'} size={size} />
    </button>
  );
}

/** «مقطع تجريبي»: placeholder clips are never presented as published work. */
export function PlaceholderTag({ className = '' }: { className?: string }) {
  const { t } = useApp();
  return <span className={cx('inline-flex items-center rounded-chip bg-ink/70 px-1.5 py-1 text-micro font-semibold leading-none text-surface backdrop-blur-sm', className)}>{t('مقطع تجريبي', 'Placeholder clip')}</span>;
}

/**
 * The full 9:16 player: tap to play or pause, sound, progress, and what sits on top of it.
 * `children` are laid over the picture (caption, handle, figures).
 */
export function ClipPlayer({ media, label, active = false, className = '', rounded = 'rounded-card', children, controls = true, loop = true, eager = false, soundClassName = 'end-2.5 top-2.5', onPlayingChange }: {
  media: FileKey; label: string; active?: boolean; className?: string; rounded?: string; children?: ReactNode; controls?: boolean; loop?: boolean; eager?: boolean; /** Where the sound button sits, so it can stay off a burnt-in caption. */ soundClassName?: string; onPlayingChange?: (p: boolean) => void;
}) {
  const { t } = useApp();
  const v = useClipVideo({ media, active, loop });
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => { onPlayingChange?.(v.playing); }, [v.playing, onPlayingChange]);
  useEffect(() => {
    if (!v.playing) return;
    let raf = 0;
    const tick = () => { const el = v.ref.current; if (el?.duration && bar.current) bar.current.style.transform = `scaleX(${el.currentTime / el.duration})`; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [v.playing, v.ref]);
  const failed = v.state === 'error';
  return (
    <div className={cx('group on-dark relative isolate overflow-hidden bg-ink text-surface', rounded, className)}>
      <img src={poster(media)} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} className="absolute inset-0 size-full object-cover" />
      <video {...v.props} aria-label={label} className={cx('absolute inset-0 size-full object-cover transition-opacity duration-200', failed && 'opacity-0')} />
      <button type="button" onClick={v.toggle} aria-label={v.playing ? t(`أوقف: ${label}`, `Pause: ${label}`) : t(`شغّل: ${label}`, `Play: ${label}`)} className="absolute inset-0 z-10 grid place-items-center -outline-offset-4">
        <span className={cx('grid size-14 place-items-center rounded-full bg-surface text-blue-700 shadow-float transition-[opacity,transform] duration-200', v.playing ? 'scale-75 opacity-0 group-hover:opacity-0' : 'opacity-100')}><Icon name="play" size={26} /></span>
      </button>
      {failed && <p className="absolute inset-x-3 top-1/2 z-20 mt-10 rounded-control bg-ink/80 p-2 text-center text-micro">{t('تعذّر تشغيل المقطع. أعد المحاولة أو افتحه على المنصة.', 'This clip could not play. Try again, or open it on the platform.')}</p>}
      <div className="pointer-events-none absolute inset-0 z-20 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">{children}</div>
      {controls && <SoundButton className={cx('absolute z-30', soundClassName)} />}
      <span dir="ltr" className="absolute inset-x-0 bottom-0 z-30 h-1 bg-surface/25"><span ref={bar} className="block h-full origin-left scale-x-0 bg-surface" /></span>
    </div>
  );
}
