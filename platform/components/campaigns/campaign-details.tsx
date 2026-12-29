'use client';

import { startTransition, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { formatCount } from '@/lib/money';
import { shortAmount, viewsLeft, type CampaignCard, type CampaignPage } from '@/lib/site/demo-campaign';
import { Button } from '@/components/ui/button';
import { A, TextLink, TileButton, TileLink } from '@/components/ui/tile';
import { useApp } from '@/components/home/app';
import { Rail } from '@/components/home/base';
import { css } from '@/components/home/css';
import { FORMAT } from '@/components/home/data';
import { Icon, PlatformIcon } from '@/components/home/icons';
import { cx } from '@/components/home/kit';
import { PlayMark, PostedProvider, Preview, usePosted } from '@/components/home/posted';
import { Earnings } from './earnings';
import { Avatar, BudgetLeft, Cover, DemoLabel, FIELD_NAME, Platforms, Rate, SaveButton } from './parts';
import { TryIt } from './try-it';

/** The examples fill their rows whatever their number: five stand as one large clip with four beside it. */
const THREE = 'sm:grid-cols-3 sm:gap-4';
const GRID: Record<number, string> = {
  4: 'sm:grid-cols-4 sm:gap-3',
  5: 'sm:grid-cols-4 sm:gap-3 sm:[&>li:first-child]:col-span-2 sm:[&>li:first-child]:row-span-2 sm:[&>li:first-child>button]:aspect-auto sm:[&>li:first-child>button]:h-full',
};

/** Everything a clipper asks before joining one campaign. The way in stays beside it, or under the thumb on a phone. */
export function CampaignDetails({ campaign, next }: { campaign: CampaignPage; next: CampaignCard }) {
  const { motion } = useApp();
  return (
    <PostedProvider clips={campaign.clips} original={null}>
      <div data-motion={motion}><Page campaign={campaign} next={next} /></div>
    </PostedProvider>
  );
}

function Page({ campaign, next }: { campaign: CampaignPage; next: CampaignCard }) {
  const t = useTranslations('market');
  const { t: th } = useApp();
  const { open } = usePosted();
  const [trying, setTrying] = useState(false);
  const tryIt = () => startTransition(() => setTrying(true));
  const first = campaign.clips[0];
  return (
    <>
      <nav aria-label={t('page.path')} className="mb-4 flex items-center gap-1.5 text-small text-muted md:mb-5">
        <A href="/campaigns" className="inline-flex min-h-11 items-center font-semibold hover:text-blue-700">{t('page.campaigns')}</A><Icon name="next" size={14} />
        <A href={`/campaigns?field=${campaign.field}`} className="inline-flex min-h-11 items-center font-semibold hover:text-blue-700">{th(FIELD_NAME[campaign.field])}</A>
      </nav>
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] desk:grid-cols-[minmax(0,1fr)_400px] xl:gap-x-16">
        <figure className="grid gap-2.5">
          <div className="relative aspect-video overflow-hidden rounded-stage bg-ink">
            <Cover campaign={campaign} sizes="(width < 64rem) 100vw, 880px" eager className="absolute inset-0 size-full" />
            {first && <button type="button" aria-haspopup="dialog" aria-label={t('watchNamed', { creator: campaign.creator })} onClick={() => open(first.id, campaign.clips)} className="group absolute inset-0 grid place-items-center -outline-offset-4"><PlayMark className="size-16 md:size-20" /></button>}
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-x-4 text-label text-muted">
            <span>{t('page.coverFrom', { creator: campaign.creator })}</span>
            <a href={campaign.cover.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 hover:text-blue-700"><PlatformIcon name="youtube" size={14} />{t('page.watchFull')}<Icon name="external" size={13} /></a>
          </figcaption>
        </figure>

        <aside className="lg:row-span-2">
          <div className="grid gap-5 rounded-stage p-4 ring-1 ring-line md:p-6 lg:sticky lg:top-[calc(var(--bar)+92px)]">
            <div className="flex items-center justify-between gap-3"><DemoLabel className="bg-blue-100 text-blue-700" /><SaveButton campaign={campaign} withText className="-my-2 -me-2 px-3" /></div>
            <div className="flex items-center gap-3"><Avatar campaign={campaign} size={52} className="size-13" /><p className="grid leading-snug"><bdi className="text-[16px] font-semibold">{campaign.creator}</bdi><span className="text-small text-muted">{th(FIELD_NAME[campaign.field])}</span></p></div>
            <h1 className="font-display text-[clamp(28px,2.6vw,38px)] leading-[1.18] font-extrabold text-balance">{campaign.title}</h1>
            <div className="rounded-card bg-blue-600 p-4 text-surface md:p-5"><Rate halalas={campaign.rate} size="text-[54px]" unit="text-blue-on" /></div>
            <BudgetLeft campaign={campaign} />
            <p className="text-small text-muted">{t('page.stillPays', { views: formatCount(viewsLeft(campaign)) })}</p>
            <Platforms list={campaign.platforms} names />
            <div className="grid gap-2.5 border-t border-line-soft pt-5"><TileLink href="/join/clipper" wide>{t('register')}</TileLink><TileButton v="outline" wide onClick={tryIt} aria-haspopup="dialog">{t('try.title')}</TileButton></div>
          </div>
        </aside>

        <div className="grid min-w-0 gap-12 md:gap-16">
          <Part title={t('page.about')}>
            <p className="text-[17px] leading-[1.9] text-pretty md:text-[18px]">{campaign.about}</p>
            <p className="mt-3 text-[15px] leading-[1.8] text-pretty text-muted">{campaign.knownFor}</p>
            <ul className="mt-4 flex flex-wrap gap-2">{campaign.accounts.map((one) => <li key={one.url}><a href={one.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-control px-3.5 text-small font-semibold ring-1 ring-line transition-colors ring-inset hover:text-blue-700 hover:ring-blue-300"><PlatformIcon name={one.platform} size={16} /><bdi>{one.label}</bdi><Icon name="external" size={13} className="text-muted" /></a></li>)}</ul>
          </Part>

          <Part title={t('page.moments')} lead={t('page.momentsLead')}>
            <ol className="grid border-t border-line md:grid-cols-2 md:gap-x-10">{campaign.moments.map((one, i) => <li key={one} className="flex items-baseline gap-4 border-b border-line py-4 text-[16px] leading-[1.6] font-semibold md:text-[17px]"><span aria-hidden="true" className="fig w-6 shrink-0 text-[22px] text-blue-600">{i + 1}</span>{one}</li>)}</ol>
          </Part>

          <Part title={t('page.examples')} lead={t('page.examplesLead', { creator: campaign.creator })}>
            <Rail
              label={t('page.examples')} until="sm" item="w-[62%]" grid={GRID[campaign.clips.length] ?? THREE}
              items={campaign.clips.map((clip) => (
                <button key={clip.id} type="button" aria-haspopup="dialog" onClick={() => open(clip.id, campaign.clips)} className="group relative block aspect-[9/16] w-full overflow-hidden rounded-stage bg-ink text-start text-surface -outline-offset-4">
                  <Preview clip={clip} sizes="(width < 36rem) 62vw, 400px" className="absolute inset-0 size-full transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]" />
                  <span className="absolute inset-0 grid place-items-center"><PlayMark className="size-13" /></span>
                  <span className="absolute inset-x-0 bottom-0 grid gap-1 bg-linear-to-t from-ink via-ink/80 to-transparent p-3.5 pt-14"><span dir="auto" className="line-clamp-2 text-small leading-snug font-semibold">{clip.title}</span><span className="flex items-center gap-1.5 text-micro text-blue-on"><PlatformIcon name={clip.platform} size={13} />{th(FORMAT[clip.platform])}</span></span>
                </button>
              ))}
            />
          </Part>

          <Part title={t('page.rules')}>
            <Seconds from={campaign.seconds[0]} to={campaign.seconds[1]} />
            <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-10">
              <List title={t('page.wanted')} items={campaign.requirements} />
              <List title={t('page.unwanted')} items={campaign.avoid} no />
            </div>
          </Part>

          <Part title={t('page.publishing')}><List items={[...campaign.publishing, t('page.ownAccount'), t('page.keepUp')]} /></Part>

          <Part title={t('page.review')}>
            <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
              {(['hand', 'person', 'count', 'pay'] as const).map((one, i) => <li key={one} className="grid content-start gap-2 border-t-2 border-blue-600 pt-4"><h3 className="flex items-baseline gap-2.5 font-display text-[20px] leading-tight font-bold"><span aria-hidden="true" className="fig text-blue-600">{i + 1}</span>{t(`page.${one}.t`)}</h3><p className="text-[15px] leading-[1.75] text-pretty text-muted">{t(`page.${one}.d`)}</p></li>)}
            </ol>
          </Part>

          <Part title={t('page.reward')} lead={t('page.rewardLead', { rate: shortAmount(campaign.rate) })}><Earnings campaign={campaign} start={50_000} /></Part>

          <Part title={t('page.questions')}>
            <div className="border-y border-line">{campaign.questions.map(({ q, a }, i) => <details key={q} open={i === 0} className="group border-line not-first:border-t"><summary className="flex min-h-15 list-none items-center justify-between gap-4 py-4 transition-colors hover:text-blue-700 [&::-webkit-details-marker]:hidden"><h3 className="font-display text-[19px] leading-[1.35] font-bold md:text-[21px]">{q}</h3><Icon name="plus" size={20} strokeWidth={2} className="shrink-0 text-blue-600 transition-transform duration-200 group-open:rotate-45" /></summary><p className="max-w-[66ch] pb-6 text-[15px] leading-[1.85] text-pretty text-muted md:text-[16px]">{a}</p></details>)}</div>
          </Part>
        </div>
      </div>

      <A href={`/campaigns/${next.slug}`} className="group mt-12 grid items-center gap-5 overflow-hidden rounded-stage bg-ink p-2.5 text-surface sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:mt-20 md:gap-9">
        <span className="relative aspect-video overflow-hidden rounded-card"><Cover campaign={next} sizes="(width < 36rem) 92vw, 520px" className="absolute inset-0 size-full transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]" /></span>
        <span className="grid gap-2 px-2.5 pb-4 sm:py-4 sm:ps-0 sm:pe-8"><span className="text-small text-blue-on">{t('page.next')}</span><span className="font-display text-[clamp(24px,3vw,42px)] leading-tight font-extrabold text-balance">{next.title}</span><span className="flex flex-wrap items-center gap-x-4 gap-y-2 text-blue-on"><Rate halalas={next.rate} size="text-[30px]" unit="text-blue-on" className="text-surface" /><Icon name="arrow" size={22} className="ms-auto transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" /></span></span>
      </A>
      <p className="mt-6 flex items-start gap-2 text-label text-pretty text-muted"><Icon name="info" size={15} className="mt-0.5 shrink-0" />{t('notReal')} <TextLink href="/campaigns" className="shrink-0">{t('page.all')}</TextLink></p>

      {/* The way in stays under the thumb. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden print:hidden">
        <Rate halalas={campaign.rate} size="text-[28px]" className="text-blue-700" />
        <Button onClick={tryIt} aria-haspopup="dialog" className="min-h-12 shrink-0">{t('try.short')}</Button>
      </div>
      <TryIt campaign={campaign} open={trying} onClose={() => setTrying(false)} />
    </>
  );
}

function Part({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return <section className="min-w-0"><h2 className="font-display text-[clamp(25px,2.5vw,36px)] leading-[1.2] font-bold text-balance">{title}</h2>{lead && <p className="lead mt-2">{lead}</p>}<div className="mt-5">{children}</div></section>;
}

function List({ title, items, no = false }: { title?: string; items: readonly string[]; no?: boolean }) {
  return (
    <div>
      {title && <h3 className="mb-3 text-[16px] font-semibold">{title}</h3>}
      <ul className="grid gap-3">{items.map((item) => <li key={item} className="grid grid-cols-[24px_1fr] gap-3 text-[15px] leading-[1.7] md:text-[16px]"><span aria-hidden="true" className={cx('mt-0.5 grid size-6 place-items-center rounded-chip', no ? 'bg-no-bg text-no-fg' : 'bg-ok-bg text-ok-fg')}><Icon name={no ? 'close' : 'check'} size={15} strokeWidth={2.4} /></span>{item}</li>)}</ul>
    </div>
  );
}

/** The clip's length, drawn on a minute and a half. */
function Seconds({ from, to }: { from: number; to: number }) {
  const t = useTranslations('market');
  const LONGEST = 90;
  return (
    <div className="rounded-card bg-line-soft p-4 md:p-5">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><span className="text-[15px] font-semibold">{t('page.length')}</span><span className="text-[15px]">{t.rich('page.seconds', { from: () => <span className="fig text-[22px] text-blue-700">{from}</span>, to: () => <span className="fig text-[22px] text-blue-700">{to}</span> })}</span></p>
      <div aria-hidden="true" className="relative mt-3 h-2.5 rounded-full bg-line"><span className="absolute inset-y-0 rounded-full bg-blue-600" ref={css({ insetInlineStart: `${(from / LONGEST) * 100}%`, width: `${((to - from) / LONGEST) * 100}%` })} /></div>
      <p className="mt-3 text-small text-muted">{t('page.shape')}</p>
    </div>
  );
}
