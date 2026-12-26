'use client';

import { useRef } from 'react';
import { useTranslations } from 'next-intl';
import type { IconName } from '@/components/ui/icon';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useApp } from './app';
import { Section, TextLink, TileLink } from './base';
import { Icon } from './icons';
import { gsap, useGSAP } from './motion';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [['brief', 'pencil'], ['open', 'megaphone'], ['review', 'eye'], ['report', 'receipt']] as const satisfies readonly (readonly [string, IconName])[];
const POINTS = ['views', 'rejected', 'rest'] as const;

/** What a campaign asks of its owner: four steps along one line that draws itself as they are read, and the three terms that matter. */
export function Advertisers() {
  const t = useTranslations('market');
  const { motion } = useApp();
  const line = useRef<HTMLOListElement>(null);
  useGSAP(() => {
    if (motion !== 'full') return;
    gsap.fromTo('[data-line]', { '--drawn': 0 }, { '--drawn': 1, ease: 'none', scrollTrigger: { trigger: line.current, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } });
  }, { scope: line, dependencies: [motion], revertOnUpdate: true });
  return (
    <Section id="advertisers" className="bg-blue-100!">
      {(h) => (
        <div className="shell grid gap-10 md:gap-14">
          <header data-reveal className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div className="grid max-w-[640px] gap-4"><h2 id={h} className="h-sec">{t('ads.title')}</h2><p className="lead">{t('ads.lead')}</p></div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3"><TileLink href="/join/advertiser">{t('launch')}</TileLink><TextLink href="/advertisers" className="inline-flex min-h-11 items-center">{t('ads.more')}</TextLink></div>
          </header>
          <ol ref={line} className="relative grid gap-y-7 lg:grid-cols-4 lg:gap-x-8">
            <li aria-hidden="true" data-line className="absolute start-[27px] top-4 bottom-10 w-0.5 bg-blue-300 [--drawn:1] lg:start-0 lg:end-[calc(25%-60px)] lg:top-[27px] lg:bottom-auto lg:h-0.5 lg:w-auto">
              <span className="block size-full origin-top scale-y-(--drawn) bg-blue-600 lg:scale-x-(--drawn) lg:scale-y-100 ltr:lg:origin-left rtl:lg:origin-right" />
            </li>
            {STEPS.map(([step, icon]) => (
              <li key={step} className="relative grid grid-cols-[56px_1fr] gap-x-4 lg:grid-cols-1 lg:gap-y-5">
                <span className="grid size-14 place-items-center rounded-card bg-blue-600 text-surface ring-6 ring-blue-100"><Icon name={icon} size={24} /></span>
                <div className="grid content-start gap-1.5"><h3 className="h-item">{t(`ads.${step}.t`)}</h3><p className="max-w-[34ch] text-[15px] leading-[1.75] text-pretty text-muted">{t(`ads.${step}.d`)}</p></div>
              </li>
            ))}
          </ol>
          <ul className="grid gap-x-8 gap-y-3 border-t border-blue-300 pt-6 sm:grid-cols-3">
            {POINTS.map((point) => <li key={point} className="flex items-start gap-2.5 text-[16px] font-semibold"><Icon name="check" size={20} strokeWidth={2.4} className="mt-0.5 shrink-0 text-blue-600" />{t(`ads.points.${point}`)}</li>)}
          </ul>
        </div>
      )}
    </Section>
  );
}
