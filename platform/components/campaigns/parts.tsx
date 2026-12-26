'use client';

import { getImageProps } from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { CampaignField } from '@/content/demo-campaigns';
import type { ClipPlatform } from '@/content/homepage-clips';
import { percentLeft, shortAmount, type CampaignCard } from '@/lib/site/demo-campaign';
import { useApp } from '@/components/home/app';
import { useSeen } from '@/components/home/base';
import { css } from '@/components/home/css';
import { FORMAT } from '@/components/home/data';
import { Icon, PlatformIcon } from '@/components/home/icons';
import { cx } from '@/components/home/kit';
import { gsap } from '@/components/home/motion';
import { Preview } from '@/components/home/posted';
import { useSaved } from './saved';

/* What a demo campaign is shown with, wherever it stands: its cover, its creator, its money, and saving it. */

export const FIELD_NAME = {
  streaming: 'fields.streaming', gaming: 'fields.gaming', entertainment: 'fields.entertainment', food: 'fields.food', travel: 'fields.travel',
  tech: 'fields.tech', cars: 'fields.cars', sports: 'fields.sports', lifestyle: 'fields.lifestyle',
} as const satisfies Record<CampaignField, string>;

/** Says that a campaign is invented. It stands on every one of them, in every place. */
export function DemoLabel({ className = '' }: { className?: string }) {
  const t = useTranslations('market');
  return <span className={cx('inline-flex items-center rounded-chip px-2 py-1 text-micro leading-none font-semibold whitespace-nowrap', className || 'bg-surface text-ink')}>{t('demo')}</span>;
}

/** A still from the creator's own video, at the address YouTube gives it. */
export function Cover({ campaign, sizes, className = '', eager = false }: { campaign: CampaignCard; sizes: string; className?: string; eager?: boolean }) {
  return <Preview clip={{ previews: campaign.cover.sources, platform: 'youtube', wide: true }} focus={campaign.cover.focus} sizes={sizes} eager={eager} className={className} />;
}

/** The creator's own profile picture. Without one, the first letter of their name. `size-*` in `className` goes with `size`. */
export function Avatar({ campaign, size = 44, className = 'size-11' }: { campaign: CampaignCard; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const look = cx('block shrink-0 overflow-hidden rounded-full bg-blue-100', className);
  if (!campaign.avatar || failed) return <span aria-hidden="true" className={cx('grid! place-items-center font-display text-[18px] font-extrabold text-blue-700', look)}>{campaign.creator.slice(0, 1)}</span>;
  const { src: from, focus } = campaign.avatar;
  // A still is wider than the circle and is closed in on: twice the size, and wider by its shape.
  const { src, srcSet } = getImageProps({ src: from, alt: '', width: focus ? size * 4 : size, height: focus ? size * 2 : size }).props;
  return (
    <span className={look}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the address and sizes are next/image's own; the element is ours so that a refused picture gives way to a letter */}
      <img
        src={src} srcSet={srcSet} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false}
        ref={(el) => { css({ objectPosition: focus && `${focus[0]}% ${focus[1]}%`, transformOrigin: focus && `50% ${focus[1]}%` })(el); if (el?.complete && !el.naturalWidth) setFailed(true); }}
        onError={() => setFailed(true)} className={cx('size-full object-cover', focus && 'scale-[2]')}
      />
    </span>
  );
}

/** «8 ر.س لكل 1,000 مشاهدة»: the figure a clipper chooses by. */
export function Rate({ halalas, size = 'text-[34px]', className = '', unit = 'text-muted' }: { halalas: number; size?: string; className?: string; unit?: string }) {
  const t = useTranslations('market');
  return (
    <p className={cx('flex flex-wrap items-baseline gap-x-1.5 leading-none', className)}>
      <span className={cx('fig leading-none!', size)}>{shortAmount(halalas)}</span>
      <span className="text-[17px] font-semibold">{t('sar')}</span>
      <span className={cx('text-small leading-none', unit)}>{t('per1000')}</span>
    </p>
  );
}

/** What is left of the rewards budget, and of how much. The bar is full when nothing has been spent. */
export function BudgetLeft({ campaign, onDark = false, className = '' }: { campaign: CampaignCard; onDark?: boolean; className?: string }) {
  const t = useTranslations('market');
  const { motion } = useApp();
  const [ref, seen] = useSeen<HTMLDivElement>('0px');
  const left = percentLeft(campaign);
  const full = motion === 'full' && !seen;
  return (
    <div ref={ref} className={cx('grid gap-2', className)}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-small">
        <span className="whitespace-nowrap">{t('left')} <strong className="fig text-[17px]">{shortAmount(campaign.remaining)}</strong> {t('sar')}</span>
        <span className={cx('whitespace-nowrap', onDark ? 'text-blue-on' : 'text-muted')}>{t('ofTotal')} <span className="fig font-bold!">{shortAmount(campaign.total)}</span> {t('sar')}</span>
      </p>
      <div role="img" aria-label={t('leftLabel', { percent: left })} className={cx('h-2 overflow-hidden rounded-full', onDark ? 'bg-surface/20' : 'bg-line')}>
        <span className={cx('block h-full rounded-full transition-[width] duration-1000 ease-out-soft', onDark ? 'bg-surface' : 'bg-blue-600')} ref={css({ width: `${full ? 100 : left}%` })} />
      </div>
    </div>
  );
}

/** Where its clips are posted, by each platform's name for a short clip. */
export function Platforms({ list, names = false, className = '' }: { list: readonly ClipPlatform[]; names?: boolean; className?: string }) {
  const { t } = useApp();
  return (
    <ul className={cx('flex flex-wrap items-center', names ? 'gap-2' : 'gap-3', className)}>
      {list.map((platform) => (
        <li key={platform} className={cx('inline-flex items-center gap-1.5', names && 'rounded-control bg-line-soft px-3 py-1.5 text-small font-semibold')}>
          <PlatformIcon name={platform} size={names ? 16 : 18} />
          <span className={names ? undefined : 'sr-only'}>{t(FORMAT[platform])}</span>
        </li>
      ))}
    </ul>
  );
}

export function SaveButton({ campaign, withText = false, className = '' }: { campaign: CampaignCard; withText?: boolean; className?: string }) {
  const t = useTranslations('market');
  const { saved, toggle } = useSaved();
  const on = saved.has(campaign.id);
  return (
    <button
      type="button" aria-pressed={on} aria-label={t('saveNamed', { title: campaign.title })} onClick={() => toggle(campaign.id)}
      className={cx('inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control text-[15px] font-semibold transition-[background-color,color,transform] active:scale-[0.94]', on ? 'text-blue-700' : 'text-ink hover:text-blue-700', className)}
    >
      <Icon name="bookmark" size={20} strokeWidth={2} className={on ? 'fill-current' : ''} />
      {withText && <span aria-hidden="true">{t(on ? 'saved' : 'save')}</span>}
    </button>
  );
}

/**
 * A figure that counts to its new value when it changes, after CountUp of React Bits
 * (https://reactbits.dev, © 2026 David Haz, MIT with the Commons Clause), driven by GSAP.
 * What it says is always the final figure; only the drawing of it moves.
 */
export function Counting({ value, format, className = '' }: { value: number; format: (value: number) => string; className?: string }) {
  const { motion } = useApp();
  const shown = useRef<HTMLSpanElement>(null);
  const from = useRef(value);
  const [first] = useState(() => format(value)); // from then on the text of the drawing is GSAP's
  useEffect(() => {
    const el = shown.current;
    if (!el) return;
    if (motion !== 'full' || from.current === value) { from.current = value; el.textContent = format(value); return; }
    const at = { n: from.current };
    const tween = gsap.to(at, { n: value, duration: 0.45, ease: 'power2.out', onUpdate: () => { from.current = at.n; el.textContent = format(Math.round(at.n)); }, onComplete: () => { from.current = value; el.textContent = format(value); } });
    return () => { tween.kill(); };
  }, [value, format, motion]);
  return (
    <span className={cx('fig', className)}>
      <span className="sr-only">{format(value)}</span>
      <span ref={shown} aria-hidden="true">{first}</span>
    </span>
  );
}
