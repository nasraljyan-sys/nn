'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { runsAsPicture, type PostedClip } from '@/lib/site/clip-player';
import { maySelfStart, useSelfPlay } from './posted';

/* How the band under the hero moves: which of its cards play by themselves, and dragging it by hand. */

/** Cards that start by themselves in one visit. Each is a video of a few megabytes, so a page left open stops at some point; hovering still plays the others. */
const MOST = 10;
/** A card starts once it is fully in the screen and stops when most of it has left. */
const IN = 0.97, OUT = 0.35;

/**
 * The cards of the band that play now, without sound: two on a laptop and one on a phone, never side by side,
 * always those that will stay in the screen the longest. A card under the mouse goes first. Cards are named by
 * their `data-live`; only the players that may run as a picture have one (clip-player.ts).
 */
export function useLiveCards(band: HTMLElement | null, rail: RefObject<HTMLElement | null>, clips: readonly PostedClip[], rtl: boolean) {
  const may = useSelfPlay();
  const [live, setLive] = useState<readonly string[]>([]);
  const [hold, setHold] = useState(false);
  const wanted = useRef<string | null>(null);

  useEffect(() => {
    if (!may || !band) return;
    let seen = false, behind = false, started = 0, now: readonly string[] = [];
    const known = new Map(clips.map((clip) => [clip.id, clip]));
    const put = (next: readonly string[]) => { if (next.join() !== now.join()) { now = next; setLive(next); } };
    const look = () => {
      if (!seen || behind || document.hidden) return;
      const width = innerWidth, room = width >= 1024 ? 2 : 1;
      const cards = [...(rail.current?.querySelectorAll<HTMLElement>('[data-live]') ?? [])].map((el) => {
        const box = el.getBoundingClientRect();
        return { key: el.dataset.live!, size: box.width, middle: box.left + box.width / 2, inside: Math.max(0, Math.min(box.right, width) - Math.max(box.left, 0)) / box.width, left: rtl ? width - box.left : box.right };
      }).filter((card) => card.inside > OUT && maySelfStart(known.get(card.key.slice(2))!));
      let next = now.filter((key) => cards.some((card) => card.key === key));
      const first = cards.find((card) => card.key === wanted.current && card.inside > 0.6);
      if (first && !next.includes(first.key)) next = [first.key, ...next].slice(0, room);
      for (const card of cards.filter((one) => one.inside > IN).sort((a, b) => b.left - a.left)) {
        if (next.length >= room || started >= MOST) break;
        const apart = next.every((key) => Math.abs(cards.find((one) => one.key === key)!.middle - card.middle) > card.size * 1.6);
        if (!next.includes(card.key) && apart) { next = [...next, card.key]; started += 1; }
      }
      put(next);
    };
    const follow = () => { setHold(!seen || behind || document.hidden); look(); };
    const watch = new IntersectionObserver(([entry]) => { seen = (entry?.intersectionRatio ?? 0) > 0.35; follow(); }, { threshold: [0, 0.35, 0.5] });
    watch.observe(band);
    const onModal = (event: Event) => { behind = (event as CustomEvent<boolean>).detail; follow(); };
    const timer = setInterval(look, 400);
    addEventListener('laqta-modal', onModal);
    document.addEventListener('visibilitychange', follow);
    return () => { watch.disconnect(); clearInterval(timer); removeEventListener('laqta-modal', onModal); document.removeEventListener('visibilitychange', follow); setLive([]); };
  }, [may, band, rail, clips, rtl]);

  /** The card the mouse rests on, or null when it has left. */
  const want = useCallback((key: string | null) => { wanted.current = key; }, []);
  return { live, hold, want };
}

/** What a card of the band needs to be found above: its round and its clip. */
export const liveName = (clip: PostedClip, round: number) => (runsAsPicture(clip) ? `${round}-${clip.id}` : undefined);

/**
 * Dragging a row that drifts by itself: the finger, or the mouse, moves the same animation forward and back, and a
 * throw runs out slowly. Nothing is measured while the row only drifts.
 */
export function useDragDrift(on: boolean) {
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; last: number; time: number; speed: number; from: number; perPixel: number; whole: number; far: boolean; drift: Animation } | null>(null);
  const dragged = useRef(false);
  const coast = useRef(0);
  useEffect(() => () => cancelAnimationFrame(coast.current), []);

  const move = (drift: Animation, time: number, whole: number) => { drift.currentTime = ((time % whole) + whole) % whole; };
  const down = (event: PointerEvent<HTMLElement>) => {
    dragged.current = false;
    const el = rail.current, drift = el?.getAnimations()[0];
    if (!on || !el || !drift || (event.pointerType === 'mouse' && event.button !== 0)) return;
    cancelAnimationFrame(coast.current);
    const whole = Number(drift.effect?.getComputedTiming().duration ?? 0), way = getComputedStyle(el).getPropertyValue('--drift').trim().startsWith('-') ? -1 : 1;
    // One round is half of the row's width, because every clip is in it twice.
    drag.current = { id: event.pointerId, x: event.clientX, last: event.clientX, time: event.timeStamp, speed: 0, from: Number(drift.currentTime ?? 0), perPixel: (way * whole) / (el.offsetWidth / 2), whole, far: false, drift };
  };
  const onMove = (event: PointerEvent<HTMLElement>) => {
    const d = drag.current, el = rail.current;
    if (!d || !el || d.id !== event.pointerId) return;
    if (!d.far) {
      if (Math.abs(event.clientX - d.x) < 7) return;
      d.far = dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      el.dataset.drag = '';
    }
    d.speed = 0.7 * ((event.clientX - d.last) / Math.max(1, event.timeStamp - d.time)) + 0.3 * d.speed;
    d.last = event.clientX;
    d.time = event.timeStamp;
    move(d.drift, d.from + (event.clientX - d.x) * d.perPixel, d.whole);
  };
  const up = (event: PointerEvent<HTMLElement>) => {
    const d = drag.current, el = rail.current;
    drag.current = null;
    if (!d?.far || !el) return;
    let speed = event.timeStamp - d.time < 80 ? d.speed : 0, last = performance.now();
    const step = (time: number) => {
      const dt = Math.min(40, time - last);
      last = time;
      if (Math.abs(speed) < 0.03) { delete el.dataset.drag; return; }
      move(d.drift, Number(d.drift.currentTime ?? 0) + speed * dt * d.perPixel, d.whole);
      speed *= Math.exp(-dt / 280);
      coast.current = requestAnimationFrame(step);
    };
    coast.current = requestAnimationFrame(step);
  };
  /** A drag that ends on a card is not a press of it. */
  const onClickCapture = (event: { preventDefault: () => void; stopPropagation: () => void }) => { if (dragged.current) { dragged.current = false; event.preventDefault(); event.stopPropagation(); } };
  return { rail, dragging: { onPointerDown: down, onPointerMove: onMove, onPointerUp: up, onPointerCancel: up, onClickCapture } };
}
