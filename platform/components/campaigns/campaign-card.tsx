'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { runsAsPicture } from '@/lib/site/clip-player';
import { labelOf, type CampaignCard as Campaign } from '@/lib/site/market';
import { formatCount } from '@/lib/money';
import { A } from '@/components/ui/tile';
import { Icon } from '@/components/home/icons';
import { cx } from '@/components/home/kit';
import { Moving } from '@/components/home/moving';
import { maySelfStart, usePosted, useSelfPlay } from '@/components/home/posted';
import { Avatar, BudgetLeft, Cover, Label, Platforms, Rate, SaveButton, useFieldName } from './parts';
import { followLight, spotlight } from './spotlight';

/** How long the mouse rests on a cover before one of the creator's clips starts on it, without sound. */
const REST = 350;

/**
 * One campaign as a clipper weighs it: whose content or what about, what it pays, what is left, and
 * where to post. The whole card opens the campaign; saving it and watching a clip are buttons of their own.
 */
export const CampaignCard = memo(function CampaignCard({ campaign, sizes = '(width < 36rem) 86vw, (width < 64rem) 46vw, 420px', eager = false }: { campaign: Campaign; sizes?: string; eager?: boolean }) {
  const t = useTranslations('market');
  const { open } = usePosted();
  const may = useSelfPlay();
  const demo = campaign.kind === 'demo' ? campaign : null;
  const clip = demo?.clips[0];
  const field = useFieldName()(campaign);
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
        <Label what={labelOf(campaign)} className="absolute start-2.5 top-2.5 bg-surface text-ink" />
        {!demo && !campaign.cover && field && <p className="absolute inset-x-4 bottom-3.5 truncate font-display text-[30px] leading-tight font-extrabold text-surface">{field}</p>}
        {demo && clip && (
          <button
            type="button" aria-haspopup="dialog" aria-label={t('watchNamed', { creator: demo.creator })} onClick={() => open(clip.id, demo.clips)}
            className="absolute end-2.5 bottom-2.5 z-10 inline-flex min-h-11 items-center gap-2 rounded-control bg-surface ps-2.5 pe-3.5 text-small font-semibold text-ink shadow-float transition-colors hover:text-blue-700"
          >
            <Icon name="play" size={18} className="text-blue-600" />{t('watch')}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4 md:p-5">
        <div className="flex items-center gap-3">
          {demo ? (
            <>
              <Avatar campaign={demo} />
              <p className="grid min-w-0 flex-1 leading-snug"><bdi className="truncate text-[15px] font-semibold">{demo.creator}</bdi><span className="truncate text-label text-muted">{field}</span></p>
            </>
          ) : (
            <h3 className="h-item min-w-0 flex-1 [overflow-wrap:anywhere]">{campaign.title}</h3>
          )}
          <SaveButton campaign={campaign} className="relative z-10 -me-2" />
        </div>
        {demo ? <h3 className="h-item">{demo.title}</h3> : <OpenFacts campaign={campaign} field={campaign.cover ? field : null} />}
        <div className="mt-auto grid gap-4">
          <div className="flex items-end justify-between gap-3 border-y border-line-soft py-4"><Rate campaign={campaign} className="text-blue-700" /><Platforms list={campaign.platforms} className="shrink-0 pb-0.5" /></div>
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

/** What an open campaign is about, when its picture does not say it, and from how many views it counts. */
function OpenFacts({ campaign, field }: { campaign: Campaign; field: string | null }) {
  const t = useTranslations('market');
  const from = campaign.kind !== 'demo' && campaign.minViews > 0 ? t('fromViews', { views: formatCount(campaign.minViews) }) : null;
  if (!field && !from) return null;
  return <p className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted">{field && <span>{field}</span>}{from && <span>{from}</span>}</p>;
}
