'use client';

import { useEffect, useRef, useState } from 'react';
import type { PostedClip } from '@/lib/site/clip-player';
import type { CampaignCard } from '@/lib/site/demo-campaign';
import { ChosenCampaign } from '@/components/campaigns/chosen';
import { Advertisers } from './advertisers';
import { useApp } from './app';
import { ClipperSteps } from './clipper-steps';
import { Calculator, Market } from './market';
import { css } from './css';
import { Faq } from './faq';
import { Fields, type FieldClip } from './fields';
import { Hero, Reel } from './hero';
import { Icon } from './icons';
import { cx } from './kit';
import { scrollToId, scrollToY, useLaterSections, useReveal, useSmoothScroll } from './motion';
import { PostedProvider } from './posted';
import { TwoWays } from './two-ways';

/**
 * The homepage, for two readers at once: the owner of the content and the clipper. The clips and the
 * creators on it are real, published on their own platforms and named; the nine campaigns and every
 * figure on them are invented, and each says so (content/demo-campaigns.ts). The movement and the
 * smooth scrolling live here only, and only for visitors who have not asked for less motion.
 */
export function HomePage({ clips, original, campaigns, fields }: { clips: readonly PostedClip[]; original: PostedClip | null; campaigns: readonly CampaignCard[]; fields: readonly FieldClip[] }) {
  const { motion } = useApp();
  const root = useRef<HTMLDivElement>(null);
  useSmoothScroll(motion);
  useLaterSections(root);
  useReveal(root, motion);

  // Arriving at a section: once more after the page has woken up, when some parts change height.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const timer = setTimeout(() => scrollToId(id, 'calm'), 80);
    return () => clearTimeout(timer);
  }, []);

  // Links to a section glide there, from the page itself and from the header and the footer around it.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = (event.target as Element).closest?.('a')?.getAttribute('href');
      if (!href?.startsWith('#') || !document.getElementById(href.slice(1)) || href === '#main') return;
      event.preventDefault();
      if (location.hash !== href) history.pushState(null, '', href);
      scrollToId(href.slice(1), motion);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [motion]);

  return (
    <PostedProvider clips={clips} original={original}>
      <ChosenCampaign campaigns={campaigns}>
        <div ref={root} data-motion={motion}>
          <Hero />
          <Reel />
          <Market />
          <ClipperSteps />
          <Calculator />
          <Fields list={fields} />
          <Advertisers />
          <Faq />
          <TwoWays />
        </div>
      </ChosenCampaign>
      <ToTop />
    </PostedProvider>
  );
}

/** Back to the top, with a ring that fills as the page is read. Not on phones, where it would lie over the page's own buttons. */
function ToTop() {
  const { t, motion } = useApp();
  const [at, setAt] = useState(0);
  useEffect(() => {
    const onScroll = () => setAt(window.scrollY < 900 ? 0 : Math.min(1, window.scrollY / (document.documentElement.scrollHeight - innerHeight)));
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  return (
    <button
      type="button"
      onClick={() => scrollToY(0, motion)}
      aria-label={t('parts.toTop')}
      inert={!at}
      className={cx(
        'fixed end-4 bottom-4 z-30 hidden size-12 place-items-center rounded-full bg-blue-100 text-blue-700 shadow-card transition-opacity duration-200 hover:bg-surface md:end-6 md:bottom-6 md:grid',
        !at && 'opacity-0',
      )}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r="22.5" fill="none" strokeWidth="2" pathLength={1} strokeDasharray={1} ref={css({ strokeDashoffset: 1 - at })} className="stroke-blue-600" />
      </svg>
      <Icon name="arrow" size={18} className="-rotate-90 rtl:rotate-90" />
    </button>
  );
}
