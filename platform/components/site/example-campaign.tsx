'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useApp } from '@/components/home/app';
import { BarList, SERIES, TimeColumns } from '@/components/home/charts';
import { campaign, clipReward, clips, duhaDaily, formatDay, formatStamp, LAST_READ, PLATFORM, readAt, type ClipStatus, type Platform } from '@/components/home/data';
import { BudgetBar, CampaignStatusBadge, ClipStatusBadge, Count, cx, DemoTag, Money, PlatformTag, Segmented, SourceTag } from '@/components/home/kit';
import { actualCpm, formatAmount, formatCount } from '@/components/home/rules';
import { Sum } from '@/components/home/base';
import { ClipThumb, useViewer } from '@/components/home/viewer';

const DUHA = campaign('duha');
const OWN = clips.filter((x) => x.campaign === 'duha');

/** The campaign's name and state on its own picture: the head of the page an advertiser opens. */
export function ExampleHead() {
  const { t, lang } = useApp();
  const tPage = useTranslations('site.example');
  return (
    <div className="relative overflow-hidden rounded-stage bg-ink text-surface">
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed file with its size written on it */}
      <img src="/media/wide.jpg" alt="" width={854} height={480} className="aspect-video w-full object-cover opacity-80" />
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ink from-15% via-ink/45 to-ink/5" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-4 md:p-7">
        <CampaignStatusBadge s={DUHA.status} />
        <p className="font-display text-[clamp(24px,2.7vw,38px)] leading-[1.15] font-extrabold">{t(DUHA.name)}</p>
        <p className="text-[15px] text-blue-on">{tPage('dates', { from: formatDay(DUHA.startsAt, lang), to: formatDay(DUHA.endsAt, lang, true) })}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-blue-on">
          {DUHA.platforms.map((name) => (
            <PlatformTag key={name} name={name} />
          ))}
          <DemoTag />
        </p>
      </div>
    </div>
  );
}

/** The campaign in five numbers, the largest first. */
export function ExampleFacts() {
  const t = useTranslations('site.example.facts');
  const { lang } = useApp();
  const fact = (label: string, value: ReactNode, note: ReactNode, wide = false) => (
    <div className={cx('flex flex-col gap-1 bg-surface p-4 md:p-6', wide && 'max-lg:col-span-2')}>
      <dt className="text-[14px] text-muted">{label}</dt>
      <dd className="mt-auto pt-1">
        {value}
        <span className="mt-1 block text-[13px] leading-5 text-muted">{note}</span>
      </dd>
    </div>
  );
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-stage bg-line ring-1 ring-line lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
      {fact(t('views'), <Count v={DUHA.views} className="text-[clamp(38px,4.4vw,60px)] text-blue-700" />, t('lastRead', { at: formatStamp(LAST_READ, lang) }), true)}
      {fact(t('clips'), <Count v={DUHA.accepted} className="text-[clamp(26px,2.6vw,36px)]" />, t('ofSubmitted', { submitted: DUHA.submitted }))}
      {fact(t('clippers'), <Count v={DUHA.clippers} className="text-[clamp(26px,2.6vw,36px)]" />, t('verified'))}
      {fact(t('cpm'), <Money v={actualCpm(DUHA.spent, DUHA.views)} className="text-[clamp(26px,2.6vw,36px)]" />, t('cpmNote'), true)}
    </dl>
  );
}

const PARTS = ['brief', 'clips', 'decisions', 'views', 'money', 'report'] as const;
/** The parts of the page in order; it slides sideways where it does not fit. */
export function ExampleNav() {
  const t = useTranslations('site.example');
  return (
    <nav aria-label={t('navLabel')} className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ol className="flex w-max gap-1 rounded-control bg-line-soft p-1 md:w-full">
        {PARTS.map((part, index) => (
          <li key={part} className="md:flex-1">
            <a href={`#${part}`} className="flex min-h-11 items-center justify-center gap-2 rounded-[7px] px-4 text-[15px] font-semibold whitespace-nowrap text-muted transition-colors hover:bg-surface hover:text-ink">
              <span className="fig text-[13px] text-blue-700">{index + 1}</span>
              {t(`${part}.nav`)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

type Shown = 'all' | ClipStatus;
/** Every clip we drew for this campaign, playable, with its decision and what it cost. */
export function ExampleClips() {
  const { t, lang } = useApp();
  const te = useTranslations('site.example.clips');
  const { open } = useViewer();
  const [shown, setShown] = useState<Shown>('all');
  const [whole, setWhole] = useState(false); // a phone shows six first
  const list = useMemo(() => OWN.filter((x) => shown === 'all' || x.status === shown), [shown]);
  const ids = list.map((x) => x.id);
  const label: Record<Shown, string> = { all: te('all'), approved: t('parts.accepted'), review: t('parts.underReview'), changes: t('parts.needsEdit'), rejected: t('parts.rejected') };
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar -mx-4 max-w-[100vw] overflow-x-auto px-4 md:mx-0 md:px-0">
          <Segmented<Shown> label={te('filter')} value={shown} onChange={setShown} options={(Object.keys(label) as Shown[]).map((v) => ({ v, label: <span className="whitespace-nowrap">{label[v]}</span> }))} className="w-max" />
        </div>
        <p className="text-small text-muted" aria-live="polite">
          {te('count', { shown: list.length, total: DUHA.submitted })}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10">
        {list.map((x, i) => (
          <li key={x.id} className={cx('flex min-w-0 flex-col gap-2.5', !whole && i >= 6 && 'max-sm:hidden')}>
            <div className="relative">
              <ClipThumb x={x} list={ids} className="w-full rounded-card!" />
              <ClipStatusBadge s={x.status} className="pointer-events-none absolute start-2.5 top-2.5" />
            </div>
            <button type="button" onClick={() => open(x.id, ids)} tabIndex={-1} aria-hidden="true" className="text-start text-[15px] leading-6 font-semibold text-pretty">
              {t(x.title)}
            </button>
            <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
              <PlatformTag name={x.platform} withName={false} />
              <bdi dir="ltr">{x.handle}</bdi>
            </p>
            {x.views > 0 ? (
              <p className="mt-auto grid gap-0.5 border-t border-line pt-2.5">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>
                    <Count v={x.views} className="text-[19px]" /> <span className="text-[13px] text-muted">{te('views')}</span>
                  </span>
                  <Money v={clipReward(x).total} className="text-[15px]" />
                </span>
                <SourceTag source={x.source} at={readAt(x)} />
              </p>
            ) : (
              <p className="mt-auto border-t border-line pt-2.5 text-[13px] leading-5 text-muted">
                {x.reason ? t(x.reason.text) : te('waiting', { on: formatDay(x.postedAt, lang) })}
              </p>
            )}
          </li>
        ))}
      </ul>
      {!whole && list.length > 6 && (
        <button type="button" onClick={() => setWhole(true)} className="min-h-12 rounded-control text-[15px] font-semibold ring-1 ring-line ring-inset sm:hidden">
          {te('showRest', { count: list.length - 6 })}
        </button>
      )}
    </div>
  );
}

/** Approved views day by day and by platform. The table behind the chart holds the exact figures. */
export function ExampleViews() {
  const { t, lang } = useApp();
  const te = useTranslations('site.example.views');
  const days = duhaDaily.map((d) => formatDay(d.day, lang));
  const names: Platform[] = ['tiktok', 'instagram', 'youtube'];
  const series = names.map((name, i) => ({ key: name, label: t(PLATFORM[name]), color: SERIES[i]!, values: duhaDaily.map((d) => d[name]) }));
  const total = (values: number[]) => values.reduce((sum, v) => sum + v, 0);
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-5">
      <div className="min-w-0 rounded-stage p-4 ring-1 ring-line ring-inset md:p-7">
        <h3 className="h-item mb-4">{te('daily')}</h3>
        <TimeColumns days={days} series={series} height={300} unit={te('unit')} caption={te('caption')} />
      </div>
      <div className="flex min-w-0 flex-col gap-5 rounded-stage p-4 ring-1 ring-line ring-inset md:p-7">
        <h3 className="h-item">{te('byPlatform')}</h3>
        <BarList
          rows={series.map((s) => ({ key: s.key, label: s.label, value: total(s.values), color: s.color }))}
        />
        <p className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4 text-[13px] text-muted">
          {te('source')}
          <DemoTag className="shrink-0" />
        </p>
      </div>
    </div>
  );
}

/** Where the rewards budget went, and the sum behind it. */
export function ExampleMoney() {
  const t = useTranslations('site.example.money');
  const left = DUHA.budget - DUHA.spent - DUHA.reserved;
  const rows = [
    { label: t('spent'), v: DUHA.spent, dot: 'bg-blue-600', note: t('spentNote') },
    { label: t('held'), v: DUHA.reserved, dot: 'bg-blue-300', note: t('heldNote') },
    { label: t('left'), v: left, dot: 'bg-line', note: t('leftNote') },
  ];
  return (
    <div className="flex flex-col gap-6 rounded-stage p-[clamp(18px,3.4vw,40px)] ring-1 ring-line ring-inset">
      <p className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="text-[16px] font-semibold">{t('budget')}</span>
        <Money v={DUHA.budget} className="text-[clamp(28px,3vw,40px)]" sim />
      </p>
      <BudgetBar spent={DUHA.spent} reserved={DUHA.reserved} budget={DUHA.budget} className="h-4!" />
      <dl className="divide-y divide-line border-y border-line">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 py-3.5">
            <dt className="flex items-center gap-2.5 text-[16px] font-semibold">
              <span aria-hidden="true" className={cx('size-3 rounded-[3px]', row.dot)} />
              {row.label}
            </dt>
            <dd>
              <Money v={row.v} className="text-[21px]" />
            </dd>
            <dd className="col-span-2 text-[14px] text-muted">{row.note}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2 rounded-card bg-blue-100 p-4 md:p-5">
        <p className="text-[14px] text-muted">{t('sumTitle')}</p>
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Sum className="text-[clamp(16px,1.7vw,22px)]">{`${formatCount(DUHA.views)} ÷ 1,000 × ${formatAmount(DUHA.rate)}`}</Sum>
          <Money v={DUHA.spent} className="text-[clamp(22px,2.4vw,30px)] text-blue-700" />
        </p>
      </div>
      <p className="flex justify-end text-muted">
        <DemoTag />
      </p>
    </div>
  );
}
