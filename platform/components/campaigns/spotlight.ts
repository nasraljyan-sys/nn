'use client';

import type { PointerEvent } from 'react';

/*
 * The light that follows the mouse over a campaign's card: SpotlightCard of React Bits
 * (https://reactbits.dev), © 2026 David Haz, MIT with the Commons Clause, kept here as two custom
 * properties and a class so that it needs no style attribute and no redraw of the card.
 */
export const spotlight = 'before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-[radial-gradient(360px_circle_at_var(--x,50%)_var(--y,60%),var(--color-blue-100),transparent_72%)] before:opacity-0 before:transition-opacity before:duration-300 hover:before:opacity-100';
export function followLight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--x', `${Math.round(event.clientX - box.left)}px`);
  event.currentTarget.style.setProperty('--y', `${Math.round(event.clientY - box.top)}px`);
}
