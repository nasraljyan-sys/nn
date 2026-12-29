'use client';

import { getImageProps } from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Platform } from '@/lib/campaigns/types';
import { labelOf, nameOf, percentLeft, shortAmount, type CampaignCard, type CampaignLabel, type OpenCard } from '@/lib/site/market';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { useApp } from '@/components/home/app';
import { useSeen } from '@/components/home/base';
import { css } from '@/components/home/css';
import { FORMAT } from '@/components/home/data';
import { Icon } from '@/components/home/icons';
import { cx } from '@/components/home/kit';
import { gsap } from '@/components/home/motion';
import { FIELD, Preview } from '@/components/home/posted';
import { useSaved } from './saved';

/* What a campaign is shown with, wherever it stands: what it is, its cover, whose content it is, its money, and saving it. */

/** Says what a campaign is: invented, an example, or open to clippers today. One stands on every campaign, in every place. */
export function Label({ what, className = '' }: { what: CampaignLabel; className?: string }) {
  const t = useTranslations('market');
  return <span className={cx('inline-flex items-center rounded-chip px-2 py-1 text-micro leading-none font-semibold whitespace-nowrap', className || 'bg-surface text-ink')}>{t(what)}</span>;
}

/** The name of its field: ours, or the agency's own words. Nothing for a campaign that names none. */
export function useFieldName() {
  const { t } = useApp();
  return (campaign: CampaignCard): string | null => (campaign.field ? t(FIELD[campaign.field]) : campaign.category);
}

/** What each platform calls a short clip, or the platform's own name where it has no word for one. */
export function usePlatformName() {
  const { t } = useApp();
  const tp = useTranslations('platforms');
  return (platform: Platform): string => (platform === 'snapchat' || platform === 'x' ? tp(platform) : t(FORMAT[platform]));
}

/** A demo campaign has a still from the creator's own video, at the address YouTube gives it; an open one has the picture the agency chose. */
export function Cover({ campaign, sizes, className = '', eager = false }: { campaign: CampaignCard; sizes: string; className?: string; eager?: boolean }) {
  if (campaign.kind !== 'demo') return <OwnCover campaign={campaign} sizes={sizes} eager={eager} className={className} />;
  return <Preview clip={{ previews: campaign.cover.sources, platform: 'youtube', wide: true }} focus={campaign.cover.focus} sizes={sizes} eager={eager} className={className} />;
}

/** An open campaign's own picture, made small by this server. Without one it stands on our ground with the logo's cut: no picture is made up. */
function OwnCover({ campaign, sizes, className, eager }: { campaign: OpenCard; sizes: string; className: string; eager: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!campaign.cover || failed) {
    return (
      <span aria-hidden="true" className={cx('block bg-blue-600', className)}>
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMaxYMid slice" className="block size-full rtl:-scale-x-100"><polygon points="96,320 189,0 239,0 146,320" className="fill-blue-700" /><polygon points="196,320 289,0 339,0 246,320" className="fill-blue-700" /></svg>
      </span>
    );
  }
  const size = { width: 1280, height: 720 };
  const { src, srcSet } = getImageProps({ src: campaign.cover, alt: '', ...size, sizes }).props;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- next/image's own address and sizes, without the inline style that the pages do not allow
    <img
      src={src} srcSet={srcSet} sizes={sizes} alt="" {...size} draggable={false} decoding="async" loading={eager ? 'eager' : 'lazy'}
      ref={(el) => { if (el?.complete && !el.naturalWidth) setFailed(true); }} onError={() => setFailed(true)} className={cx('object-cover', className)}
    />
  );
}

/** The creator's own profile picture, or the campaign's cover. Without either, the first letter of its name. `size-*` in `className` goes with `size`. */
export function Avatar({ campaign, size = 44, className = 'size-11' }: { campaign: CampaignCard; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const look = cx('block shrink-0 overflow-hidden rounded-full bg-blue-100', className);
  const picture = campaign.kind === 'demo' ? campaign.avatar : campaign.cover === null ? null : { src: campaign.cover };
  if (!picture || failed) return <span aria-hidden="true" className={cx('grid! place-items-center font-display text-[18px] font-extrabold text-blue-700', look)}>{nameOf(campaign).slice(0, 1)}</span>;
  const { src: from, focus }: { src: string; focus?: readonly [number, number] } = picture;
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

/** «8 ر.س لكل 1,000 مشاهدة»: the figure a clipper chooses by. A campaign may pay for the accepted clip instead, or as well. With `short`, the first of the two alone. */
export function Rate({ campaign, size = 'text-[34px]', className = '', unit = 'text-muted', short = false }: { campaign: CampaignCard; size?: string; className?: string; unit?: string; short?: boolean }) {
  const t = useTranslations('market');
  const fixed = campaign.kind === 'demo' ? 0 : campaign.fixed;
  const byViews = campaign.rate > 0;
  return (
    <div className={cx('grid gap-2', className)}>
      <p className="flex flex-wrap items-baseline gap-x-1.5 leading-none">
        <span className={cx('fig leading-none!', size)}>{shortAmount(byViews ? campaign.rate : fixed)}</span>
        <span className="text-[17px] font-semibold">{t('sar')}</span>
        <span className={cx('text-small leading-none', unit)}>{t(byViews ? 'per1000' : 'perClip')}</span>
      </p>
      {byViews && fixed > 0 && !short && <p className={cx('text-small leading-tight', unit)}>{t('plusClip', { amount: shortAmount(fixed) })}</p>}
    </div>
  );
}

/**
 * A campaign in a short row: its picture, its name, what is left, and what it pays. `soft` is the look
 * of the smaller words; `labelled` says in the row what the campaign is, where the list holds more than one kind.
 */
export function Row({ campaign, labelled, soft, figure = '' }: { campaign: CampaignCard; labelled: boolean; soft: string; figure?: string }) {
  const t = useTranslations('market');
  const left = percentLeft(campaign);
  const byViews = campaign.rate > 0;
  // A creator's name fits on one line; a campaign's title may need two on a phone, in place of what is left.
  const titled = campaign.kind !== 'demo';
  return (
    <>
      <span className="relative aspect-[16/10] overflow-hidden rounded-[9px] bg-ink"><Cover campaign={campaign} sizes="124px" className="absolute inset-0 size-full" /></span>
      <span className="grid min-w-0 gap-0.5"><bdi className={cx('text-[15px] font-semibold md:text-[17px]', titled ? 'line-clamp-2 leading-snug [overflow-wrap:anywhere]' : 'truncate')}>{nameOf(campaign)}</bdi>{(labelled || left !== null) && <span className={cx('text-label leading-snug', soft)}>{labelled && <span className="block font-semibold">{t(labelOf(campaign))}</span>}{left !== null && <span className={titled ? 'max-md:hidden' : undefined}>{t('leftShort', { percent: left })}</span>}</span>}</span>
      <span className="grid justify-items-end pe-2 md:pe-3"><span className={cx('fig text-[26px] leading-none! md:text-[30px]', figure)}>{shortAmount(byViews || campaign.kind === 'demo' ? campaign.rate : campaign.fixed)}</span><span className={cx('text-micro whitespace-nowrap', soft)}>{t(byViews ? 'sarPer1000' : 'sarPerClip')}</span></span>
    </>
  );
}

/** What is left of the rewards budget: of how much, for a demo campaign; as a share alone for an open one (BR-8.3). The bar is full when nothing has been spent. */
export function BudgetLeft({ campaign, onDark = false, className = '' }: { campaign: CampaignCard; onDark?: boolean; className?: string }) {
  const t = useTranslations('market');
  const { motion } = useApp();
  const [ref, seen] = useSeen<HTMLDivElement>('0px');
  const left = percentLeft(campaign);
  const full = motion === 'full' && !seen;
  if (left === null) return null;
  return (
    <div ref={ref} className={cx('grid gap-2', className)}>
      {campaign.kind === 'demo' ? (
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-small">
          <span className="whitespace-nowrap">{t('left')} <strong className="fig text-[17px]">{shortAmount(campaign.remaining)}</strong> {t('sar')}</span>
          <span className={cx('whitespace-nowrap', onDark ? 'text-blue-on' : 'text-muted')}>{t('ofTotal')} <span className="fig font-bold!">{shortAmount(campaign.total)}</span> {t('sar')}</span>
        </p>
      ) : (
        <p className="text-small">{t.rich('leftShare', { percent: left, b: (chunks) => <strong className="fig text-[17px]">{chunks}</strong> })}</p>
      )}
      <div role="img" aria-label={t('leftLabel', { percent: left })} className={cx('h-2 overflow-hidden rounded-full', onDark ? 'bg-surface/20' : 'bg-line')}>
        <span className={cx('block h-full rounded-full transition-[width] duration-1000 ease-out-soft', onDark ? 'bg-surface' : 'bg-blue-600')} ref={css({ width: `${full ? 100 : left}%` })} />
      </div>
    </div>
  );
}

/** Where its clips are posted, by each platform's name for a short clip. */
export function Platforms({ list, names = false, className = '' }: { list: readonly Platform[]; names?: boolean; className?: string }) {
  const nameOfPlatform = usePlatformName();
  return (
    <ul className={cx('flex flex-wrap items-center', names ? 'gap-2' : 'gap-3', className)}>
      {list.map((platform) => (
        <li key={platform} className={cx('inline-flex items-center gap-1.5', names && 'rounded-control bg-line-soft px-3 py-1.5 text-small font-semibold')}>
          <PlatformIcon platform={platform} size={names ? 16 : 18} />
          <span className={names ? undefined : 'sr-only'}>{nameOfPlatform(platform)}</span>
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
