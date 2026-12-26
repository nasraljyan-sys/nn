'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { runsAsPicture } from '@/lib/site/clip-player';
import type { CampaignCard as Campaign } from '@/lib/site/demo-campaign';
import { A } from '@/components/ui/tile';
import { useApp } from '@/components/home/app';
import { Icon } from '@/components/home/icons';
import { cx } from '@/components/home/kit';
import { Moving } from '@/components/home/moving';
import { maySelfStart, usePosted, useSelfPlay } from '@/components/home/posted';
import { Avatar, BudgetLeft, Cover, DemoLabel, FIELD_NAME, Platforms, Rate, SaveButton } from './parts';
import { followLight, spotlight } from './spotlight';

/** How long the mouse rests on a cover before one of the creator's clips starts on it, without sound. */
const REST = 350;

/**
 * One demo campaign as a clipper weighs it: whose content, what it pays, what is left, and where to
 * post. The whole card opens the campaign; saving it and watching a clip are buttons of their own.
 */
export const CampaignCard = memo(function CampaignCard({ campaign, sizes = '(width < 36rem) 86vw, (width < 64rem) 46vw, 420px', eager = false }: { campaign: Campaign; sizes?: string; eager?: boolean }) {
  const t = useTranslations('market');
  const { t: th } = useApp();
  const { open } = usePosted();
  const may = useSelfPlay();
  const clip = campaign.clips[0];
  const [live, setLive] = useState(false);
  const [shown, setShown] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const plays = clip !== undefined && runsAsPicture(clip);
  return (
    <article
      onPointerMove={followLight}
      onPointerEnter={(event) => { if (may && plays && event.pointerType === 'mouse' && maySelfStart(clip)) timer.current = window.setTimeout(() => setLive(true), REST); }}
      onPointerLeave={() => { clearTimeout(timer.current); setLive(false); setShown(false); }}
      className={cx('group/card relative isolate flex h-full flex-col rounded-stage bg-surface ring-1 ring-line transition-shadow duration-300 hover:shadow-float hover:ring-blue-300', spotlight)}
    >
      <div className="relative m-2 mb-0 aspect-[16/10] overflow-hidden rounded-card bg-ink">
        <Cover campaign={campaign} sizes={sizes} eager={eager} className="absolute inset-0 size-full transition-transform duration-700 ease-out-soft group-hover/card:scale-[1.03]" />
        {live && plays && (
          <>
            <span className={cx('absolute inset-0 bg-ink/60 transition-opacity duration-300', !shown && 'opacity-0')} />
            <span className={cx('absolute inset-y-2.5 start-1/2 aspect-[9/16] -translate-x-1/2 transition-opacity duration-300 rtl:translate-x-1/2', !shown && 'opacity-0')}>
              <Moving clip={clip} hold={false} shown={shown} onShown={setShown} />
            </span>
          </>
        )}
        <DemoLabel className="absolute start-2.5 top-2.5 bg-surface text-ink" />
        {clip && (
          <button
            type="button" aria-haspopup="dialog" aria-label={t('watchNamed', { creator: campaign.creator })} onClick={() => open(clip.id, campaign.clips)}
            className="absolute end-2.5 bottom-2.5 z-10 inline-flex min-h-11 items-center gap-2 rounded-control bg-surface ps-2.5 pe-3.5 text-small font-semibold text-ink shadow-float transition-colors hover:text-blue-700"
          >
            <Icon name="play" size={18} className="text-blue-600" />{t('watch')}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4 md:p-5">
        <div className="flex items-center gap-3">
          <Avatar campaign={campaign} />
          <p className="grid min-w-0 flex-1 leading-snug"><bdi className="truncate text-[15px] font-semibold">{campaign.creator}</bdi><span className="truncate text-label text-muted">{th(FIELD_NAME[campaign.field])}</span></p>
          <SaveButton campaign={campaign} className="relative z-10 -me-2" />
        </div>
        <h3 className="h-item">{campaign.title}</h3>
        <div className="mt-auto grid gap-4">
          <div className="flex items-end justify-between gap-3 border-y border-line-soft py-4"><Rate halalas={campaign.rate} className="text-blue-700" /><Platforms list={campaign.platforms} className="shrink-0 pb-0.5" /></div>
          <BudgetLeft campaign={campaign} />
          {/* Stretched over the whole card. */}
          <A
            href={`/campaigns/${campaign.slug}`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[13px] bg-line-soft px-4 text-[15px] font-semibold transition-colors duration-200 group-hover/card:bg-blue-600 group-hover/card:text-surface after:absolute after:inset-0 after:rounded-stage"
          >
            {t('details')}<span className="sr-only">: {campaign.title}</span><Icon name="arrow" size={18} />
          </A>
        </div>
      </div>
    </article>
  );
});
