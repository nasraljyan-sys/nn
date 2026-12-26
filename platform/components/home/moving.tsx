'use client';

import { useEffect, useRef, useState } from 'react';
import { playerAddress, playerOrder, readPlayerNews, type PostedClip } from '@/lib/site/clip-player';
import { css, refs } from './css';
import { cx } from './kit';
import { notAgain } from './posted';

/** The width TikTok's player is drawn at before it is made small enough for a card. */
const DRAWN = 360;

/** A clip that moves in the place of its picture: TikTok's own player, without sound or controls. It appears once it really plays. */
export function Moving({ clip, hold, shown, onShown }: { clip: PostedClip; hold: boolean; shown: boolean; onShown: (shown: boolean) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [gone, setGone] = useState(false);
  const held = useRef(hold);
  const { origin } = new URL(playerAddress(clip, 'picture'));
  useEffect(() => {
    held.current = hold;
    if (shown) frame.current?.contentWindow?.postMessage(playerOrder(clip.platform, hold ? 'pause' : 'play'), origin);
  }, [hold, shown, clip, origin]);
  useEffect(() => {
    if (gone) return;
    let playing = false;
    const giveUp = (why: 'failed' | 'refused') => { notAgain(clip, why); setGone(true); };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== origin) return;
      const news = readPlayerNews(clip.platform, event.data);
      if (news === 'failed' || news === 'refused') giveUp(news);
      if (news === 'playing' && !playing) { playing = true; onShown(true); }
    };
    const patience = setTimeout(() => { if (!playing && !held.current) giveUp('failed'); }, 9000);
    addEventListener('message', onMessage);
    return () => { clearTimeout(patience); removeEventListener('message', onMessage); onShown(false); };
  }, [clip, origin, onShown, gone]);
  if (gone) return null;
  return (
    <span aria-hidden="true" dir="ltr" className={cx('pointer-events-none absolute inset-0 overflow-hidden rounded-stage bg-ink transition-opacity duration-300', !shown && 'opacity-0')}>
      <iframe
        ref={refs(frame, (el: HTMLIFrameElement | null) => { if (el) el.style.transform = `scale(${(el.parentElement!.clientWidth + 1) / DRAWN})`; })} src={playerAddress(clip, 'picture')} title="" tabIndex={-1} inert
        allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className="absolute start-0 top-0 h-[640px] w-[360px] origin-top-left border-0"
      />
    </span>
  );
}
