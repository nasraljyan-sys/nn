'use client';

import { useCallback, useLayoutEffect, useRef } from 'react';
import { Flip } from 'gsap/Flip';
import { useApp } from '@/components/home/app';
import { gsap } from '@/components/home/motion';

gsap.registerPlugin(Flip);

/**
 * Cards glide to their new places when a list is sorted or filtered. Call `before` in the event
 * that changes the list; `order` names what is shown, in its order.
 */
export function useFlip(order: string) {
  const { motion } = useApp();
  const list = useRef<HTMLUListElement>(null);
  const last = useRef<Flip.FlipState | null>(null);
  const before = useCallback(() => {
    if (motion === 'full' && list.current) last.current = Flip.getState([...list.current.children]);
  }, [motion]);
  useLayoutEffect(() => {
    const state = last.current;
    last.current = null;
    if (!state || !list.current) return;
    const cards = [...list.current.children];
    Flip.killFlipsOf(cards);
    const move = Flip.from(state, {
      targets: cards, duration: 0.45, ease: 'power2.inOut', clearProps: 'transform',
      onEnter: (arrived) => gsap.fromTo(arrived, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.35, clearProps: 'transform,opacity' }),
    });
    return () => { move.progress(1); };
  }, [order]);
  return { list, before };
}
