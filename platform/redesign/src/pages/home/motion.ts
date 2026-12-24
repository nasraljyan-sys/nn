import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect } from 'react';
import type { Motion } from '@/app/state';

gsap.registerPlugin(useGSAP, ScrollTrigger);
export { gsap, ScrollTrigger, useGSAP };

let lenis: Lenis | null = null;
const barHeight = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-px')) || 0;

/** Smooth wheel scrolling on the homepage only, under full motion, for mouse and trackpad. Touch keeps the device's own scrolling. */
export function useSmoothScroll(motion: Motion) {
  useEffect(() => {
    if (motion !== 'full' || !matchMedia('(pointer: fine)').matches) return;
    const l = new Lenis({ autoRaf: true, lerp: 0.14, anchors: false });
    lenis = l;
    l.on('scroll', ScrollTrigger.update);
    const onModal = (e: Event) => { if ((e as CustomEvent<boolean>).detail) l.stop(); else l.start(); };
    addEventListener('laqta-modal', onModal);
    return () => { removeEventListener('laqta-modal', onModal); l.destroy(); lenis = null; };
  }, [motion]);
}
export function scrollToY(y: number, motion: Motion) {
  if (lenis) lenis.scrollTo(y, { duration: 1 });
  else window.scrollTo({ top: y, behavior: motion === 'full' ? 'smooth' : 'auto' });
}
export function scrollToId(id: string, motion: Motion) {
  const el = document.getElementById(id);
  if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 60 - barHeight(), motion);
}
/** Brings marked blocks in once, as they arrive. Without motion they are simply there. */
export function useReveal(scope: React.RefObject<HTMLElement | null>, motion: Motion, deps: unknown[] = []) {
  useGSAP(() => {
    if (motion !== 'full') return;
    for (const el of gsap.utils.toArray<HTMLElement>('[data-reveal]')) {
      const kids = el.dataset.reveal === 'children' ? [...el.children] : [el];
      gsap.from(kids, { y: 34, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
    }
  }, { scope, dependencies: [motion, ...deps], revertOnUpdate: true });
}
