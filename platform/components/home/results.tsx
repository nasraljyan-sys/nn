'use client';

import { css } from './css';
import { A } from '@/components/ui/tile';
import { EXAMPLE, useApp, type HomeKey } from './app';
import type { ClipCategory } from '@/content/homepage-clips';
import { campaign, campaigns, CATEGORY, FORMAT, type Campaign } from './data';
import { formatCount } from './rules';
import { Icon } from './icons';
import { cx, DemoTag } from './kit';
import { usePosted } from './posted';
import { Head, phoneWide, Rail, Rolling, Section, TileLink } from './base';

/* `like` picks the real clips that a demo campaign's button opens: the same kind of talk, never the campaign's own. */
const SHOWN: { id: string; img: string; alt: HomeKey; at?: string; like?: ClipCategory }[] = [
  { id: 'duha', img: 'wide', alt: 'results.altPodcast', at: '50% 40%' },
  { id: 'league', img: 'w-football', alt: 'results.altFootball', like: 'sports' },
  { id: 'corner', img: 'w-burger', alt: 'results.altBurger', like: 'food' },
  { id: 'dunes', img: 'w-desert', alt: 'results.altDesert', like: 'travel' },
];

function Case({ x, img, alt, at, like }: { x: Campaign; img: string; alt: string; at?: string; like?: ClipCategory }) {
  const { t, lang } = useApp();
  const { clips, open } = usePosted();
  const full = !like; // one campaign has a full page of its own; the others open real clips of the same kind
  const similar = clips.filter((c) => c.category === like), shown = similar.length ? similar : clips;
  const on = new Intl.ListFormat(lang, { type: 'conjunction' }).format(x.platforms.map((k) => t(FORMAT[k])));
  const go = 'after:absolute after:inset-0 after:z-10 after:rounded-stage text-start';
  const name = <>{t(x.name)} <span aria-hidden="true" className="text-muted max-[1379px]:hidden">·</span> <span className="whitespace-nowrap max-[1379px]:block"><span className="fig font-bold!">{formatCount(x.views)}</span> {t('results.approvedViews')}</span></>;
  return (
    <article className="group relative grid gap-4 md:gap-5">
      <div className="relative aspect-video overflow-hidden rounded-stage bg-blue-100">
        <img src={`/media/${img}.jpg`} alt={alt} width={1280} height={720} loading="lazy" className="size-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.035]" ref={css({ objectPosition: at })} />
        <span className="absolute start-3 top-3 rounded-chip bg-surface px-2.5 py-1 text-[13px] font-semibold text-ink md:start-4 md:top-4">{t(CATEGORY[x.category])}</span>
        <span aria-hidden="true" className="absolute end-3 bottom-3 inline-flex min-h-9 items-center gap-2 rounded-control bg-ink/85 px-3 text-[13px] font-semibold text-surface ring-1 ring-surface/25 transition-colors group-hover:bg-blue-600 md:end-4 md:bottom-4"><Icon name={full ? 'arrow' : 'play'} size={15} />{full ? t('results.openCampaign') : similar.length ? t('results.watchSimilar') : t('results.watchExamples')}</span>
      </div>
      <div className="grid gap-1.5">
        <h3 className="h-item lg:text-[22px]!">{full ? <A href={EXAMPLE} className={go}>{name}</A> : <button type="button" aria-haspopup="dialog" onClick={() => open(shown[0]!.id, shown)} className={go}>{name}</button>}</h3>
        <p className="text-[15px] leading-[1.75] text-muted text-pretty md:text-[16px]">{t('results.submittedClipsWereAcceptedPosted', { clips: t('parts.clipsCount', { count: x.accepted, shown: String(x.accepted) }), accepted: x.accepted, submitted: x.submitted, on })}</p>
      </div>
    </article>
  );
}

export function Results() {
  const { t } = useApp();
  const sum = (k: 'views' | 'accepted' | 'submitted') => campaigns.reduce((a, x) => a + x[k], 0);
  const views = sum('views'), accepted = sum('accepted'), submitted = sum('submitted');
  const totals = [
    { v: formatCount(views), l: t('results.approvedViewsAcrossSixDemo') },
    { v: formatCount(accepted), l: t('results.clipsAcceptedAfterReviewOut', { clips: t('parts.clipsCount', { count: submitted, shown: String(submitted) }), submitted }) },
    { v: `${Math.round((accepted / submitted) * 100)}%`, l: t('results.submittedClipsAcceptedRestDo') },
  ];
  return (
    <Section id="results">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('results.sampleCampaigns')} title={<>{t('results.fullCampaigns')} <span className="inline-block">{t('results.briefSettlement')}</span></>} sub={<>{t('results.fourCampaignsDemoDataShowing')} <DemoTag className="align-[2px]" /></>} />
          <div data-reveal className="mt-10 md:mt-14">
            <Rail label={t('results.sampleCampaigns')} grid="lg:grid-cols-2 lg:gap-x-14 lg:gap-y-14" item="w-[84%] sm:w-[62%]" items={SHOWN.map((s) => <Case key={s.id} x={campaign(s.id)} img={s.img} alt={t(s.alt)} {...(s.at ? { at: s.at } : {})} {...(s.like ? { like: s.like } : {})} />)} />
          </div>
          <dl data-reveal="children" className="mx-auto mt-14 grid max-w-[980px] gap-9 text-center md:mt-20 md:grid-cols-3 md:gap-8">
            {totals.map((x, i) => (
              <div key={i} className={cx('flex flex-col-reverse items-center justify-end gap-2', i > 0 && 'md:border-s md:border-line')}>
                <dt className="max-w-[24ch] text-[15px] leading-[1.7] text-muted text-balance">{x.l}</dt>
                <dd><Rolling value={x.v} className="text-[34px] md:text-[40px]" /></dd>
              </div>
            ))}
          </dl>
          <div data-reveal className="mt-12 flex justify-center md:mt-16"><TileLink v="outline" href={EXAMPLE} className={phoneWide}>{t('results.openFullCampaign')}</TileLink></div>
        </div>
      )}
    </Section>
  );
}
