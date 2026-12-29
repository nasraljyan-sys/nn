'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect } from 'react';
import type { Motion } from './app';

gsap.registerPlugin(useGSAP, ScrollTrigger);
export { gsap, useGSAP, ScrollTrigger };

let lenis: Lenis | null = null;
/** The strip above every page outside production (env-banner.tsx). */
const barHeight = () => parseFloat(getComputedStyle(document.body).getPropertyValue('--bar')) || 0;

/** Smooth wheel scrolling on the homepage only, under full motion, for mouse and trackpad. Touch keeps the device's own scrolling. */
export function useSmoothScroll(motion: Motion) {
  useEffect(() => {
    if (motion !== 'full' || !matchMedia('(pointer: fine)').matches) return;
    const l = new Lenis({ autoRaf: true, lerp: 0.14, anchors: false });
    lenis = l;
    // Without this, what follows the scroll is painted one frame late.
    l.on('scroll', ScrollTrigger.update);
    const onModal = (e: Event) => { if ((e as CustomEvent<boolean>).detail) l.stop(); else l.start(); };
    addEventListener('laqta-modal', onModal);
    return () => { removeEventListener('laqta-modal', onModal); l.destroy(); lenis = null; };
  }, [motion]);
}
/**
 * The sections under the first screens (`.later` in globals.css) are laid out only when they come
 * near, so the first paint does not wait for a page of twenty screens. Once the page is loaded and
 * idle they are laid out one after the other, and from then on every height is the real one.
 * On a touch screen each then goes back to resting while it is out of sight, keeping that height:
 * opening the menu or a sheet restyles all that is laid out, a quarter of a second on a phone.
 */
export function useLaterSections(scope: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const rest = [...(scope.current?.querySelectorAll<HTMLElement>('.later') ?? [])];
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 60));
    const touch = matchMedia('(pointer: coarse)').matches;
    let live = true;
    const next = () => {
      const section = live ? rest.shift() : undefined;
      if (!section) return;
      section.style.contentVisibility = 'visible';
      if (touch) {
        const { paddingTop, paddingBottom } = getComputedStyle(section);
        section.style.containIntrinsicBlockSize = `auto ${section.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)}px`;
        section.style.contentVisibility = 'auto';
      }
      idle(next);
    };
    const start = () => idle(next);
    if (document.readyState === 'complete') start();
    else addEventListener('load', start, { once: true });
    return () => {
      live = false;
      removeEventListener('load', start);
    };
  }, [scope]);
}
/** All of them now: a jump to a section has to know how far it is. */
function layOutAll() {
  for (const section of document.querySelectorAll<HTMLElement>('.later')) section.style.contentVisibility = 'visible';
}

export function scrollToY(y: number, motion: Motion) {
  if (lenis) lenis.scrollTo(y, { duration: 1 });
  else window.scrollTo({ top: y, behavior: motion === 'full' ? 'smooth' : 'auto' });
}
export function scrollToId(id: string, motion: Motion) {
  const el = document.getElementById(id);
  if (!el) return;
  layOutAll();
  scrollToY(el.getBoundingClientRect().top + window.scrollY - 60 - barHeight(), motion);
  // The keyboard goes on from the section, as it would after the browser's own jump.
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
}
/** Brings marked blocks in once, as they arrive. Without motion they are simply there. */
export function useReveal(scope: React.RefObject<HTMLElement | null>, motion: Motion) {
  useGSAP(
    () => {
      const root = scope.current;
      if (motion !== 'full' || !root) return;
      const parts = (el: HTMLElement) => (el.dataset.reveal === 'children' ? ([...el.children] as HTMLElement[]) : [el]);
      const show = (el: HTMLElement) => parts(el).forEach((part) => (part.style.opacity = ''));
      // In the order of the page; each leaves the list when it is brought in.
      let waiting = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
      const arrival = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            const at = isIntersecting ? waiting.indexOf(target as HTMLElement) : -1;
            if (at < 0) continue;
            // What was jumped over on the way here is simply there when the visitor scrolls back.
            const passed = waiting.slice(0, at).filter((el) => el.getBoundingClientRect().bottom < 0);
            passed.forEach(show);
            waiting = waiting.filter((el) => el !== target && !passed.includes(el));
            arrival.unobserve(target);
            gsap.fromTo(parts(target as HTMLElement), { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity' });
          }
        },
        { rootMargin: '0px 0px -14% 0px' },
      );
      for (const el of waiting) {
        for (const part of parts(el)) part.style.opacity = '0';
        arrival.observe(el);
      }
      return () => {
        arrival.disconnect();
        waiting.forEach(show);
      };
    },
    { scope, dependencies: [motion], revertOnUpdate: true },
  );
}
