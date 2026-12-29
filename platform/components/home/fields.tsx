'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { ContentField } from '@/content/content-fields';
import type { PostedClip } from '@/lib/site/clip-player';
import { useChosen } from '@/components/campaigns/chosen';
import { TileLink } from '@/components/ui/tile';
import { Rail, Section } from './base';
import { css } from './css';
import { Icon, PlatformIcon } from './icons';
import { cx } from './kit';
import { PlayMark, Preview, usePosted } from './posted';

export interface FieldClip { field: ContentField; clip: PostedClip; focus?: readonly [number, number]; slice?: number }

/**
 * The nine fields of content a campaign can be about, each opened by a real clip somebody published
 * in it. On wide screens they stand as slices of one picture and the one under the mouse opens; on
 * narrow ones they are a row to swipe. A press plays the clip in its platform's player.
 */
export function Fields({ list }: { list: readonly FieldClip[] }) {
  const t = useTranslations('market');
  const { campaigns } = useChosen();
  const { open } = usePosted();
  const [at, setAt] = useState(0);
  const clips = list.map((one) => one.clip);
  const slug = (field: ContentField) => campaigns.find((one) => one.field === field)?.slug;
  const foot = (field: ContentField) => {
    const to = slug(field);
    return to ? <TileLink s="md" v="dark" href={`/campaigns/${to}`}>{t('kinds.demo')}</TileLink> : <TileLink s="md" v="dark" href="/join/advertiser">{t('kinds.launch')}</TileLink>;
  };
  const credit = (clip: PostedClip) => <span className="flex min-w-0 items-center gap-1.5 text-label text-blue-on"><PlatformIcon name={clip.platform} size={14} className="shrink-0" /><bdi className="truncate">{clip.creator}</bdi></span>;
  return (
    <Section id="fields">
      {(h) => (
        <div className="shell">
          <header data-reveal className="mx-auto mb-8 grid max-w-[760px] justify-items-center gap-4 text-center md:mb-12">
            <h2 id={h} className="h-sec">{t('kinds.title')}</h2>
            <p className="lead max-w-[56ch]">{t('kinds.lead')}</p>
          </header>
          <ul className="hidden h-[500px] gap-2 lg:flex" aria-label={t('kinds.label')}>
            {list.map(({ field, clip, focus, slice = 50 }, i) => {
              const on = i === at;
              return (
                <li key={field} onPointerEnter={(event) => event.pointerType === 'mouse' && setAt(i)} className={cx('relative min-w-0 basis-0 overflow-hidden rounded-stage bg-ink text-surface transition-[flex-grow] duration-500 ease-out-soft', on ? 'grow-[3.6]' : 'grow')}>
                  <button type="button" aria-haspopup="dialog" aria-label={t('kinds.play', { field: t(`kinds.${field}.t`), creator: clip.creator })} onFocus={() => setAt(i)} onClick={() => open(clip.id, clips)} className="group absolute inset-0 grid place-items-center -outline-offset-4">
                    {/* As wide as an open slice, so that opening one does not stretch its picture. A closed one is moved to its subject. */}
                    <span className="absolute inset-y-0 start-1/2 w-[400px] -translate-x-1/2 rtl:translate-x-1/2">
                      <span ref={css({ '--to': `${(50 - slice) * 4}px` })} className={cx('block size-full transition-[transform,opacity] duration-700 ease-out-soft', on ? 'translate-x-0' : 'translate-x-(--to,0px) opacity-75')}><Preview clip={clip} focus={focus} sizes="400px" className="size-full" /></span>
                    </span>
                    <PlayMark className={cx('relative size-14 transition-opacity duration-300', !on && 'opacity-0')} />
                  </button>
                  <span aria-hidden="true" className={cx('pointer-events-none absolute inset-x-0 bottom-0 flex h-4/5 items-end justify-center bg-linear-to-t from-ink to-transparent pb-6 transition-opacity duration-300', on && 'opacity-0')}>
                    <span className="font-display text-[20px] font-bold whitespace-nowrap [writing-mode:vertical-rl] rtl:rotate-180">{t(`kinds.${field}.s`)}</span>
                  </span>
                  <div className={cx('pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-ink via-ink/85 via-55% to-transparent pt-24 transition-opacity duration-300', on ? 'opacity-100 delay-150' : 'invisible opacity-0')}>
                    <div className="grid w-[360px] gap-3 p-5">
                      {credit(clip)}
                      <h3 className="font-display text-[25px] leading-tight font-bold text-balance">{t(`kinds.${field}.t`)}</h3>
                      <p className="text-small text-blue-on">{t(`kinds.${field}.d`)}</p>
                      <div className={cx(on && 'pointer-events-auto')}>{foot(field)}</div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Rail
            label={t('kinds.label')} className="lg:hidden" grid="" item="w-[68%] sm:w-[38%]"
            items={list.map(({ field, clip, focus }) => (
              <div key={field} className="relative aspect-[3/4.6] overflow-hidden rounded-stage bg-ink text-surface">
                <button type="button" aria-haspopup="dialog" aria-label={t('kinds.play', { field: t(`kinds.${field}.t`), creator: clip.creator })} onClick={() => open(clip.id, clips)} className="group absolute inset-0 grid place-items-center pb-24 -outline-offset-4">
                  <Preview clip={clip} focus={focus} sizes="(width < 36rem) 68vw, 38vw" className="absolute inset-0 size-full" />
                  <PlayMark className="relative size-13" />
                </button>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 grid gap-2 bg-linear-to-t from-ink via-ink/85 via-60% to-transparent p-4 pt-20">
                  {credit(clip)}
                  <h3 className="font-display text-[22px] leading-tight font-bold text-balance">{t(`kinds.${field}.t`)}</h3>
                  <div className="pointer-events-auto mt-1">{foot(field)}</div>
                </div>
              </div>
            ))}
          />
          <p className="mt-6 flex items-center justify-center gap-2 text-center text-label text-muted"><Icon name="info" size={15} className="shrink-0" />{t('kinds.note')}</p>
        </div>
      )}
    </Section>
  );
}
