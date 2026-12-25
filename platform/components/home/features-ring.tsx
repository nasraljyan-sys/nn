'use client';

import { css, refs } from './css';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useApp } from './app';
import { PLATFORM } from './data';
import { useWidth } from './charts';
import { Icon, PlatformIcon } from './icons';
import { cx, Tag } from './kit';
import { poster } from './player';
import { Preview, usePosted } from './posted';

const N = 16; // places in the ring; a shorter list of clips goes round again
const STEP = 360 / N;
const TILT = 12;
const SIN = Math.sin((TILT * Math.PI) / 180), COS = Math.cos((TILT * Math.PI) / 180);
const IDLE = 5.5; // degrees a second
const rad = (d: number) => (d * Math.PI) / 180;
const wrap = (i: number) => ((i % N) + N) % N;

/** Sizes follow the panel's width. The front clip stands at the picture plane, so it is drawn at its own size and stays sharp. */
function shape(w: number) {
  const phone = w < 512;
  const h = phone ? Math.round(474 + Math.max(0, w - 358) * 0.4) : Math.round(Math.min(576, Math.max(500, w * 0.96)));
  const depth = phone ? 720 : 920;
  const r = phone ? Math.min(w * 0.8, 290) : w * 0.63;
  const cw = Math.round(((2 * Math.PI * r) / N) * 0.84), ch = Math.round((cw * 16) / 9);
  const foot = phone ? 122 : 92; // room the floating bar takes
  const cy = h / 2 - foot - 18 - r * SIN - (ch / 2) * COS;
  const mid = depth / (depth + r); // how small things are at the ring's centre
  const sw = Math.round((phone ? 164 : Math.min(224, w * 0.37)) / mid), sh = Math.round((sw * 9) / 16);
  const sy = ((phone ? 116 : 104) - h / 2) / mid - cy;
  return { phone, h, depth, r, cw, ch, cy, sw, sh, sy };
}

/**
 * The source episode in the middle and its clips turning around it.
 * Drag (with a little momentum), arrow keys, or the two buttons turn it. Under full motion it also turns slowly
 * by itself while it is on screen, until it is paused, touched, hovered or focused.
 */
export function Ring() {
  const { t, dir, motion } = useApp();
  const { clips, open } = usePosted();
  const ring = useMemo(() => Array.from({ length: N }, (_, i) => clips[i % clips.length]!), [clips]);
  const [box, w] = useWidth<HTMLDivElement>();
  const s = shape(w || 590);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const floor = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const side = dir === 'rtl' ? -1 : 1; // the next clip waits on the side reading goes to
  const m = useRef({ spin: 0, vel: 0, idle: 0, target: null as number | null, held: false, rest: 0, drag: null as { id: number; x: number; from: number; far: number; at: number } | null });
  const wake = useRef(() => {});

  const { r, depth, cy } = s;
  useEffect(() => {
    if (!w) return;
    const k = m.current;
    let raf = 0, last = 0, seen = false, shown = NaN, was = -1;
    const paint = () => {
      if (k.spin === shown) return;
      shown = k.spin;
      for (let i = 0; i < N; i++) {
        const el = cards.current[i];
        if (!el) continue;
        const a = side * i * STEP + k.spin, sin = Math.sin(rad(a)), cos = Math.cos(rad(a));
        // Which side of the clip the eye sees. From behind it is turned over, so no picture or word is ever mirrored.
        const eye = sin * (0 - r * sin) + cos * SIN * (0 - (cy + r * cos * SIN)) + cos * COS * (depth + r - r * cos * COS);
        const back = eye < 0;
        const near = Math.min(1, Math.max(0, (cos + 0.62) / 1.2));
        el.style.transform = `rotateY(${a}deg) translateZ(${r}px)${back ? ' rotateY(180deg)' : ''}`;
        el.style.opacity = String(0.3 + 0.7 * near * near * (3 - 2 * near));
        el.dataset.back = String(back);
      }
      if (floor.current) floor.current.style.transform = `translateY(${s.ch / 2 + 8}px) rotateX(90deg) rotateZ(${-k.spin}deg)`;
      const f = wrap(Math.round((-k.spin * side) / STEP));
      if (f !== was) { was = f; setFront(f); }
    };
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let busy = true;
      const free = motion === 'full' && !paused && !k.held;
      if (k.drag) k.idle = 0;
      else if (k.target !== null) {
        k.spin += (k.target - k.spin) * (motion === 'full' ? 1 - Math.exp(-dt * 7) : 1);
        if (Math.abs(k.target - k.spin) < 0.04) { k.spin = k.target; k.target = null; k.rest = now + 2600; busy = free; }
      } else if (Math.abs(k.vel) > 7) {
        k.spin += k.vel * dt;
        k.vel *= Math.exp(-dt * 2.3);
      } else if (k.vel) {
        // The last of the momentum settles on the nearest clip.
        k.target = Math.round((k.spin + k.vel * 0.2) / STEP) * STEP;
        k.vel = 0;
      } else {
        const goal = free && now > k.rest ? IDLE : 0;
        k.idle += (goal - k.idle) * (1 - Math.exp(-dt * (goal ? 2.2 : 6)));
        if (!goal && k.idle < 0.03) k.idle = 0;
        k.spin -= side * k.idle * dt;
        busy = free || k.idle > 0;
      }
      paint();
      raf = busy ? requestAnimationFrame(step) : 0;
    };
    wake.current = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const io = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; if (seen) wake.current(); else { cancelAnimationFrame(raf); raf = 0; } }, { threshold: 0.12 });
    if (stage.current) io.observe(stage.current);
    const onModal = (e: Event) => { k.held = (e as CustomEvent<boolean>).detail; wake.current(); };
    addEventListener('laqta-modal', onModal);
    paint();
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('laqta-modal', onModal); wake.current = () => {}; };
  }, [w, r, depth, cy, s.ch, side, motion, paused]);

  const hold = (on: boolean) => { m.current.held = on; wake.current(); };
  const turnTo = useCallback((i: number) => {
    const k = m.current;
    const now = Math.round(((k.target ?? k.spin) * -side) / STEP);
    let d = wrap(i) - wrap(now);
    if (d > N / 2) d -= N; else if (d < -N / 2) d += N;
    k.vel = 0; k.target = -side * (now + d) * STEP;
    wake.current();
  }, [side]);
  const turn = (d: number) => { const k = m.current; turnTo(wrap(Math.round(((k.target ?? k.spin) * -side) / STEP) + d)); };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    const k = m.current;
    k.drag = { id: e.pointerId, x: e.clientX, from: e.clientX, far: 0, at: e.timeStamp };
    k.target = null; k.vel = 0;
    wake.current();
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const k = m.current, d = k.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dt = Math.max(1, e.timeStamp - d.at) / 1000;
    d.far = Math.max(d.far, Math.abs(e.clientX - d.from));
    if (d.far > 5 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    const turned = (dx / r) * (180 / Math.PI); // the front clip stays under the finger
    k.spin += turned;
    k.vel += (Math.max(-420, Math.min(420, turned / dt)) - k.vel) * 0.35;
    d.x = e.clientX; d.at = e.timeStamp;
  };
  const up = (e: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const k = m.current, d = k.drag;
    if (!d || d.id !== e.pointerId) return;
    k.drag = null;
    k.rest = performance.now() + 2600;
    if (motion !== 'full' || e.timeStamp - d.at > 90) k.vel = 0;
    if (d.far > 5) { if (!k.vel) k.target = Math.round(k.spin / STEP) * STEP; }
    else if (!cancelled) {
      const hit = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i;
      if (hit !== undefined) { if (Number(hit) === front) open(ring[front]!.id); else turnTo(Number(hit)); }
    }
    wake.current();
  };
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? side : e.key === 'ArrowLeft' ? -side : e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
    if (d) turn(d);
    else if (e.key === 'Home') turnTo(0);
    else if (e.key === 'End') turnTo(N - 1);
    else if (e.key === 'Enter') open(ring[front]!.id);
    else return;
    e.preventDefault();
  };

  const x = ring[front]!;
  const button = 'grid size-11 place-items-center rounded-control bg-surface text-ink shadow-card ring-1 ring-line transition-colors hover:text-blue-700 hover:ring-blue-300';

  return (
    <div ref={refs(box, css({ height: s.h }))} className="@container relative overflow-hidden rounded-stage bg-linear-to-t from-blue-100 to-blue-100/40 ring-1 ring-line ring-inset">
      <div
        ref={refs(stage, css({ perspective: depth }))} role="slider" tabIndex={0} aria-label={t('features.ringClipsAroundEpisode')} aria-valuemin={1} aria-valuemax={N} aria-valuenow={front + 1}
        aria-valuetext={`${x.title}${t('features.text2')}${x.creator}${t('features.text2')}${t(PLATFORM[x.platform])}`}
        onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => up(e, true)} onLostPointerCapture={(e) => up(e, true)}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') hold(true); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') hold(false); }}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) hold(true); }} onBlur={() => hold(false)}
        className="absolute inset-0 cursor-grab touch-pan-y overflow-hidden rounded-stage select-none active:cursor-grabbing focus-visible:-outline-offset-3"
      >
        <div className="absolute top-1/2 start-1/2 size-0 [transform-style:preserve-3d]" ref={css({ transform: `translate3d(0, ${cy}px, ${-r}px) rotateX(${-TILT}deg)` })}>
          <div ref={refs(floor, css({ width: r * 2.3, height: r * 2.3, left: -r * 1.15, top: -r * 1.15 }))} className="pointer-events-none absolute"><Floor /></div>
          <div className="pointer-events-none absolute overflow-hidden rounded-card bg-surface p-1.5 shadow-float" ref={css({ width: s.sw, height: s.sh, left: -s.sw / 2, top: -s.sh / 2, transform: `translateY(${s.sy}px) rotateX(${TILT}deg)` })}>
            <img src={poster('wide')} alt="" width={854} height={480} loading="lazy" draggable={false} className="size-full rounded-control object-cover" />
            <span className="absolute start-3.5 bottom-3.5 rounded-chip bg-surface px-2.5 py-1 text-[17px] leading-6 font-semibold text-ink">{t('features.episode')}</span>
          </div>
          {ring.map((c, i) => (
            <div key={i} ref={refs((el: HTMLDivElement | null) => { cards.current[i] = el; }, css({ width: s.cw, height: s.ch, left: -s.cw / 2, top: -s.ch / 2 }))} data-i={i} className={cx('group/clip absolute overflow-hidden rounded-control bg-ink shadow-float ring-2 will-change-transform', i === front ? 'ring-blue-600' : 'ring-surface')}>
              <Preview clip={c} sizes="(width < 40rem) 96px, 128px" className="size-full" />
              <span className="absolute start-1.5 top-1.5 grid size-6 place-items-center rounded-chip bg-ink/75 text-surface transition-opacity duration-200 group-data-[back=true]/clip:opacity-0"><PlatformIcon name={c.platform} size={13} /></span>
              <span className="absolute inset-x-1.5 bottom-2 flex justify-center transition-opacity duration-200 group-data-[back=true]/clip:opacity-0"><span className="grid size-8 place-items-center rounded-full bg-surface text-blue-700"><Icon name="play" size={14} /></span></span>
            </div>
          ))}
        </div>
      </div>

      <div className={cx('pointer-events-none absolute start-4 grid h-11 content-center justify-items-start gap-1 text-micro text-muted', s.phone ? 'top-3' : 'top-4')}><p className="flex items-center gap-1.5"><Icon name="drag" size={16} className="rotate-90" />{t('features.dragSpin')}</p><Tag>{t('posted.examples')}</Tag></div>
      <div className={cx('absolute end-3 flex gap-1.5', s.phone ? 'top-3' : 'top-4')}>
        {motion === 'full' && <button type="button" aria-pressed={paused} aria-label={t('features.stopTurningItself')} title={paused ? t('features.keepTurning') : t('features.stopTurning')} onClick={() => setPaused((v) => !v)} className={button}><Icon name={paused ? 'play' : 'pause'} size={16} /></button>}
        <Turn label={t('features.previousClip')} onClick={() => turn(-1)} className={button} turned />
        <Turn label={t('features.nextClip')} onClick={() => turn(1)} className={button} />
      </div>

      <div className="absolute inset-x-3 bottom-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-card bg-surface/96 px-4 py-3 shadow-card ring-1 ring-line @lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <p className="flex items-center gap-1.5 text-micro text-muted"><PlatformIcon name={x.platform} size={14} /><bdi className="truncate font-semibold text-ink">{x.creator}</bdi></p>
        <p dir="auto" className="line-clamp-1 text-small @max-lg:row-start-2">{x.title}</p>
        <button type="button" aria-haspopup="dialog" onClick={() => open(x.id)} className="inline-flex min-h-11 items-center gap-1.5 justify-self-end text-small font-semibold text-blue-700 @max-lg:row-span-2"><Icon name="play" size={14} />{t('features.watch')}<span className="sr-only">: {x.title}</span></button>
      </div>
    </div>
  );
}

/** The ground the ring stands on: one line from the episode to the foot of every clip. */
function Floor() {
  const lines = Array.from({ length: N }, (_, i) => { const a = rad(i * STEP); return <path key={i} d={`M${100 + 33 * Math.sin(a)} ${100 + 33 * Math.cos(a)}L${100 + 87 * Math.sin(a)} ${100 + 87 * Math.cos(a)}`} />; });
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className="block size-full">
      <circle cx="100" cy="100" r="87" className="fill-surface/70 stroke-blue-300" strokeWidth=".5" />
      <circle cx="100" cy="100" r="56" fill="none" className="stroke-blue-300/70" strokeWidth=".4" />
      <circle cx="100" cy="100" r="33" className="fill-blue-300/30" />
      <g fill="none" className="stroke-blue-300" strokeWidth=".5" strokeDasharray="2 2">{lines}</g>
    </svg>
  );
}

function Turn({ label, onClick, className, turned = false }: { label: string; onClick: () => void; className: string; turned?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className={className}><Icon name="chevron" size={18} className={turned ? 'rotate-180' : ''} /></button>;
}
