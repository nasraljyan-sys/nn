'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useApp } from './app';
import { Icon } from './icons';
import { cx } from './kit';
import { Credit, PostedPlayer, Preview, usePosted, useSelfPlay } from './posted';
import { Head, Section } from './base';

/** How long a clip rests in the middle before it starts by itself. */
const REST = 650;
const SIZES = '(width < 48rem) 74vw, 300px';
/* aria-disabled, not disabled: the button keeps its focus at either end of the row. */
const step = 'grid size-11 place-items-center rounded-control bg-surface text-ink ring-1 ring-line transition-colors hover:bg-blue-100 hover:text-blue-700 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-surface aria-disabled:hover:text-ink';

/**
 * Framed clips in a row that runs past both edges of the screen. Native scroll with snap for touch and
 * trackpad, dragging for a mouse, arrow keys and buttons for everyone. One clip from every field. Only the clip
 * in the middle can be played; where its platform allows, it starts by itself without sound.
 */
export function ClipRow() {
  const { t, dir, motion } = useApp();
  const { clips } = usePosted();
  const list = useMemo(() => clips.filter((clip, i) => clips.findIndex((one) => one.category === clip.category) === i), [clips]);
  const count = list.length, first = Math.floor(count / 2); // the row opens on its middle clip, with neighbours on both sides
  const rail = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(first);
  const now = useRef(first);
  const drag = useRef<{ x: number; from: number; last: number; time: number; speed: number; on: boolean } | null>(null);
  const dragged = useRef(false);
  const rtl = dir === 'rtl';

  /** Signed distance of each card's middle from the row's middle. */
  const offsets = useCallback(() => {
    const el = rail.current;
    if (!el) return [];
    const b = el.getBoundingClientRect(), mid = b.left + b.width / 2;
    return [...el.children].map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2 - mid; });
  }, []);
  const nearest = useCallback((shift = 0) => { let best = 0; const all = offsets(); all.forEach((x, i) => { if (Math.abs(x + shift) < Math.abs(all[best]! + shift)) best = i; }); return best; }, [offsets]);
  const to = useCallback((i: number, smooth = true) => {
    const x = offsets()[Math.max(0, Math.min(count - 1, i))];
    // A scroll by nothing makes a snapping row jump one clip back.
    if (x !== undefined && Math.abs(x) > 1) rail.current?.scrollBy({ left: x, behavior: smooth && motion === 'full' ? 'smooth' : 'auto' });
  }, [offsets, motion, count]);
  useLayoutEffect(() => {
    now.current = first;
    // Fires once on start, then keeps the same clip in the middle when the screen turns or resizes.
    const ro = new ResizeObserver(() => to(now.current, false));
    if (rail.current) ro.observe(rail.current);
    return () => ro.disconnect();
  }, [dir, to, first]);

  // The middle clip plays by itself once the row stands still in the screen.
  const may = useSelfPlay();
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setNear((entry?.intersectionRatio ?? 0) > 0.4), { threshold: [0, 0.4, 0.5] });
    if (stage.current) watch.observe(stage.current);
    return () => watch.disconnect();
  }, []);
  const [rested, setRested] = useState(-1);
  const ready = may && near;
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setRested(at), REST);
    return () => clearTimeout(timer);
  }, [at, ready]);
  const [quiet, setQuiet] = useState(false); // it runs now, without sound unless asked for
  const [loud, setLoud] = useState(-1);

  const frame = useRef(0);
  const onScroll = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => { frame.current = 0; now.current = nearest(); setAt(now.current); });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const d = e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : e.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
    if (d) { e.preventDefault(); to(at + d); }
    if (e.key === 'Home') { e.preventDefault(); to(0); }
    if (e.key === 'End') { e.preventDefault(); to(count - 1); }
  };

  const down = (e: PointerEvent<HTMLUListElement>) => {
    dragged.current = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, from: e.currentTarget.scrollLeft, last: e.clientX, time: e.timeStamp, speed: 0, on: false };
  };
  const move = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current, el = e.currentTarget;
    if (!d) return;
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.on = dragged.current = true;
      el.setPointerCapture(e.pointerId);
      el.style.scrollSnapType = 'none';
      el.style.cursor = 'grabbing';
    }
    const dt = Math.max(1, e.timeStamp - d.time);
    d.speed = 0.7 * ((e.clientX - d.last) / dt) + 0.3 * d.speed;
    d.last = e.clientX;
    d.time = e.timeStamp;
    el.scrollLeft = d.from - (e.clientX - d.x);
  };
  const up = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current, el = e.currentTarget;
    drag.current = null;
    if (!d?.on) return;
    el.style.cursor = '';
    to(nearest(e.timeStamp - d.time < 80 ? d.speed * 220 : 0));
    // Snapping comes back once the throw has settled, or it would cut the movement short.
    const back = () => { el.style.scrollSnapType = ''; el.removeEventListener('scrollend', back); clearTimeout(timer); };
    const timer = window.setTimeout(back, 900);
    el.addEventListener('scrollend', back);
  };

  return (
    <Section id="clips" className="overflow-hidden">
      {(h) => (
        <>
          <div className="shell"><Head id={h} badge={t('posted.examples')} title={t('clips.clipsWayAudienceSeesThem')} sub={t('clips.oneFromEveryField')} /></div>
          <div data-reveal ref={stage} className="mt-8 md:mt-11">
            <ul ref={rail} onScroll={onScroll} onKeyDown={onKeyDown} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} tabIndex={0} aria-label={t('clips.clipsUseArrowKeys')}
              onClickCapture={(e) => { if (dragged.current) { dragged.current = false; e.preventDefault(); e.stopPropagation(); } }}
              className="no-scrollbar flex cursor-grab snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain -my-8 py-10 -outline-offset-4 select-none [--w:min(74vw,300px)] md:gap-5">
              {list.map((c, i) => {
                const on = i === at;
                return (
                  <li key={c.id} aria-current={on || undefined} onClick={on ? undefined : () => to(i)} className={cx('w-(--w) shrink-0 snap-center rounded-stage bg-surface p-2 ring-1 transition-shadow duration-300 first:ms-[calc(50%-var(--w)/2)] last:me-[calc(50%-var(--w)/2)]', on ? 'ring-blue-300 md:shadow-float' : 'group ring-line hover:ring-blue-300')}>
                    {on
                      ? <PostedPlayer clip={c} self={may && rested === i} loud={loud === i} onSelf={setQuiet} sizes={SIZES} className="aspect-[9/16] w-full" rounded="rounded-[13px]" />
                      : <span className="relative block aspect-[9/16] w-full overflow-hidden rounded-[13px] bg-ink"><Preview clip={c} sizes={SIZES} className="absolute inset-0 size-full transition-transform duration-700 ease-out-soft group-hover:scale-[1.035]" /></span>}
                    <Credit clip={c} className="px-1 pt-1.5">
                      {on && quiet && <button type="button" aria-pressed={loud === i} aria-label={t(loud === i ? 'clips.soundOff' : 'clips.soundOn')} title={t(loud === i ? 'clips.soundOff' : 'clips.soundOn')} onClick={() => setLoud(loud === i ? -1 : i)} className="grid size-11 place-items-center rounded-control text-blue-700 transition-colors hover:bg-blue-100"><Icon name={loud === i ? 'sound' : 'mute'} size={20} /></button>}
                    </Credit>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="shell mt-6 grid justify-items-center gap-5">
            <div className="flex items-center gap-4">
              <button type="button" aria-label={t('clips.previousClip')} aria-disabled={at === 0} onClick={() => to(at - 1)} className={step}><Icon name="next" size={20} className="rotate-180" /></button>
              <span aria-hidden="true" className="flex items-center gap-1.5">{list.map((c, i) => <span key={c.id} className={cx('h-2 rounded-full transition-[width,background-color] duration-300', i === at ? 'w-6 bg-blue-600' : 'w-2 bg-line')} />)}</span>
              <button type="button" aria-label={t('clips.nextClip')} aria-disabled={at === count - 1} onClick={() => to(at + 1)} className={step}><Icon name="next" size={20} /></button>
            </div>
            <p role="status" className="sr-only">{t('clips.clip', { value: at + 1, length: count, title: list[at]!.title, account: list[at]!.creator })}</p>
            <p className="max-w-[64ch] text-center text-[13px] leading-[1.8] text-muted text-pretty">{t('clips.examplesNotOurs')}</p>
          </div>
        </>
      )}
    </Section>
  );
}
