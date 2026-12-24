import { useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, formatDay, PLATFORM, type Platform } from '@/data/demo';
import { actualCpm } from '@/data/rules';
import { SERIES, TimeColumns } from '@/ui/charts';
import { Icon, PlatformIcon } from '@/ui/icons';
import { BudgetBar, Button, buttonClass, CampaignStatusBadge, Count, cx, DemoTag, Money, Panel, Percent, Segmented } from '@/ui/kit';
import { ClipThumb } from '@/video/viewer';
import { BestClip, ClipColumns } from './ClipColumns';
import { CampaignStill, MoreLink, N, OpinionButtons, Pop, popItem, ReadLine, useDays } from './parts';
import { byPlatform, daily, find, lacksSource, lastRead, mine, myClips, openDraft, PLATFORMS, set, startNew, useStore, waiting, type Mine } from './store';

export function Overview() {
  const { t, p, lang, href } = useApp();
  const s = useStore();
  const c = find(s.campaign);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [range, setRange] = useState<'7' | '14' | '24'>('14');
  const totals = byPlatform(c.id);
  const pf = platform && c.platforms.includes(platform) ? platform : null;
  const accepted = myClips.filter((x) => x.campaign === c.id && x.status === 'approved' && (!pf || x.platform === pf)).sort((a, b) => b.views - a.views);
  const shownViews = accepted.reduce((a, x) => a + x.views, 0);
  const rest = { views: Math.max(0, (pf ? totals[pf] : c.views) - shownViews), count: pf ? undefined : c.accepted - accepted.length };
  const days = (daily[c.id] ?? []).slice(-Number(range));
  const keys = pf ? [pf] : c.platforms;
  const inRange = days.reduce((a, d) => a + keys.reduce((b, k) => b + d[k], 0), 0);

  return (
    <>
      <Head c={c} onPick={() => setPlatform(null)} />
      <MoneyStrip c={c} />

      <section aria-label={t('أداء المقاطع', 'Clip performance')} className="mt-5 min-w-0 rounded-card bg-surface ring-1 ring-line">
        <div role="group" aria-label={t('قارن المنصات. اختيار منصة يصفّي المقاطع والرسم.', 'Compare platforms. Picking one filters the clips and the chart.')} className="grid grid-cols-6 border-b border-line md:grid-cols-[1.35fr_repeat(3,1fr)]">
          <PlatformCell on={!pf} onClick={() => setPlatform(null)} label={t('مشاهدات معتمدة، كل المنصات', 'Approved views, all platforms')} v={c.views} share={100} big note={<ReadLine at={lastRead(c)} className="mt-2" />} className="col-span-6 md:col-span-1" />
          {PLATFORMS.map((k) => c.platforms.includes(k)
            ? <PlatformCell key={k} on={pf === k} onClick={() => setPlatform(pf === k ? null : k)} platform={k} label={p(PLATFORM[k])} v={totals[k]} share={(totals[k] / c.views) * 100} className={c.platforms.length === 3 ? 'col-span-2 md:col-span-1' : 'col-span-3 md:col-span-1'} />
            : <div key={k} className="hidden border-s border-line px-4 py-3 text-small text-muted md:grid md:content-center">{t(`${PLATFORM[k].ar} ليس ضمن هذه الحملة`, `${PLATFORM[k].en} is not in this campaign`)}</div>)}
        </div>
        <div className="px-4 pt-4 pb-4 md:px-5">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="d-4">{pf ? t(`أعلى مقاطع ${PLATFORM[pf].ar} مشاهدة`, `Most watched on ${PLATFORM[pf].en}`) : t('أعلى المقاطع مشاهدة', 'Most watched clips')}</h2>
            <p className="text-small text-muted">{t('قُبل ', '')}<N n={c.accepted} noun="clip" />{t(' من ', ' accepted of ')}<span className="fig">{c.submitted}</span>{t(' سُلّمت', ' submitted')}{pf && t(' في الحملة كلها', ' across the whole campaign')}</p>
          </div>
          <div className="sr-only" role="status">{pf ? t(`المعروض: ${PLATFORM[pf].ar}`, `Showing: ${PLATFORM[pf].en}`) : t('المعروض: كل المنصات', 'Showing: all platforms')}</div>
          {accepted.length >= 3 ? <ClipColumns clips={accepted} rest={rest} scope={`${c.id}-${pf}`} /> : accepted[0] ? <div className="pt-3"><BestClip key={accepted[0].id} x={accepted[0]} rest={rest} /></div>
            : <p className="py-10 text-center text-small text-muted">{t(`لا مقاطع معروضة من ${pf ? PLATFORM[pf].ar : 'هذه الحملة'} في المعاينة.`, `This preview shows no clips from ${pf ? PLATFORM[pf].en : 'this campaign'}.`)}</p>}
        </div>
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Waiting />
        <Panel title={t('المشاهدات المعتمدة يومياً', 'Approved views per day')}
          action={<Segmented value={range} onChange={setRange} label={t('المدة', 'Range')} options={(['7', '14', '24'] as const).map((v) => ({ v, label: <span className="whitespace-nowrap"><span className="fig">{v}</span> {t(v === '7' ? 'أيام' : 'يوماً', 'days')}</span> }))} />}>
          <p className="-mt-3 mb-3 text-small text-muted"><Count v={inRange} className="text-[22px] text-ink" /> {pf ? t(`من ${PLATFORM[pf].ar} في هذه المدة`, `from ${PLATFORM[pf].en} in this range`) : t('في هذه المدة', 'in this range')}</p>
          <div className="[&_svg]:overflow-visible"><TimeColumns height={212} days={days.map((d) => formatDay(d.day, lang))} unit={t('مشاهدات معتمدة', 'Approved views')} caption={t(`المشاهدات المعتمدة يومياً في «${c.name.ar}»`, `Approved views per day in “${c.name.en}”`)}
            series={keys.map((k, i) => ({ key: k, label: p(PLATFORM[k]), color: SERIES[i as 0 | 1 | 2], values: days.map((d) => d[k]) }))} /></div>
          <p className="mt-3 flex justify-end border-t border-line-soft pt-2"><MoreLink href={href('advertiser', 'reports')} onClick={() => set({ report: c.id })}>{t('تقرير الحملة', 'Campaign report')}</MoreLink></p>
        </Panel>
      </div>
    </>
  );
}

function Head({ c, onPick }: { c: Mine; onPick: () => void }) {
  const { t, p, href } = useApp();
  const s = useStore();
  const span = useDays();
  const running = mine(s).filter((x) => x.status === 'active');
  const others = mine(s).length - running.length;
  return (
    <header className="mb-4 flex items-center gap-x-3 gap-y-3 md:mb-5 md:gap-x-6">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <CampaignStill c={c} className="h-[72px] w-[46px]" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="d-2 min-w-0">
              <Pop label={t(`${c.name.ar}. اختر حملة أخرى`, `${c.name.en}. Choose another campaign`)} width="w-[min(340px,calc(100vw-92px))]" buttonClass="-ms-2 inline-flex min-h-10 items-center gap-2 rounded-control px-2 text-start transition-colors hover:bg-line-soft" button={<>{p(c.name)}<Icon name="down" size={20} className="text-muted" /></>}>
                {(close) => (
                  <>
                    {running.map((x) => (
                      <button key={x.id} type="button" aria-pressed={x.id === c.id} onClick={() => { set({ campaign: x.id as 'duha' | 'summer' }); onPick(); close(); }} className={cx(popItem, 'py-1.5', x.id === c.id && 'bg-blue-100 hover:bg-blue-100')}>
                        <CampaignStill c={x} className="h-13 w-[33px]" />
                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p(x.name)}</span><span className="block text-micro text-muted">{t('صُرف ', 'Spent ')}<Percent v={(x.spent / x.budget) * 100} /> · <Count v={x.views} /> {t('مشاهدة', 'views')}</span></span>
                        {x.id === c.id && <Icon name="check" size={18} className="text-blue-700" />}
                      </button>
                    ))}
                    <a href={href('advertiser', 'campaigns')} className={cx(popItem, 'mt-1 border-t border-line-soft text-blue-700')}>{t('حملات أخرى', 'Other campaigns')}<span className="fig ms-auto">{others}</span></a>
                  </>
                )}
              </Pop>
            </h1>
            <CampaignStatusBadge s={c.status} /><DemoTag className="text-muted" />
          </div>
          <p className="text-small text-muted">{span(c.startsAt, c.endsAt)}<span className="hidden sm:inline"> · <N n={c.clippers} noun="clipper" /></span></p>
        </div>
      </div>
      <a href={href('advertiser', 'new')} onClick={startNew} aria-label={t('حملة جديدة', 'New campaign')} className="grid size-11 shrink-0 place-items-center self-start rounded-control bg-blue-600 text-surface sm:hidden"><Icon name="plus" size={20} /></a>
      <div className="hidden gap-2 sm:flex">
        {c.id === 'duha' && <a href={href('campaign')} className={buttonClass('secondary')}>{t('صفحة الحملة', 'Campaign page')}</a>}
        <NewButton />
      </div>
    </header>
  );
}

/** What needs this person, across all their campaigns. */
function Waiting() {
  const { t, p, lang, go } = useApp();
  const s = useStore();
  const { opinions } = s;
  const left = waiting.filter((x) => !opinions[x.id]).length;
  const drafts = mine(s).filter((x) => x.status === 'draft');
  return (
    <Panel title={t('بانتظارك', 'Waiting for you')} action={<span className="text-small text-muted" role="status">{left ? <><N n={left} noun="clip" /> {t('بلا رأي', left === 1 ? 'has no opinion' : 'have no opinion')}</> : t('أبديت رأيك في الكل', 'You reviewed them all')}</span>} pad={false}>
      <ul className="px-4 pb-2 md:px-5">
        {waiting.map((x) => (
          <li key={x.id} className="flex items-center gap-3 border-t border-line-soft py-2.5 first:border-0">
            <ClipThumb x={x} list={waiting.map((w) => w.id)} audience="advertiser" glyph="sm" className="w-9 shrink-0" />
            <div className="min-w-0 flex-1"><p className="truncate text-small font-semibold">{p(x.title)}</p><p className="truncate text-micro text-muted">{p(campaign(x.campaign).name)}</p><p className="text-micro text-muted">{t('منذ ', '')}<N n={x.waitingHours ?? 0} noun="hour" />{t('', ' ago')}</p></div>
            <OpinionButtons x={x} />
          </li>
        ))}
        {drafts.map((x) => (
          <li key={x.id} className="flex items-center gap-3 border-t border-line-soft py-2.5">
            <CampaignStill c={x} className="h-16 w-9" />
            <div className="min-w-0 flex-1"><p className="truncate text-small font-semibold">{p(x.name)}</p><p className="text-micro text-muted">{lacksSource(x) ? t('مسودة ينقصها المحتوى', 'Draft with no footage yet') : t('مسودة لم تُرسل بعد', 'Draft, not sent yet')}</p></div>
            <Button v="secondary" s="sm" className="max-md:h-11" onClick={() => { openDraft(x.id, lang === 'en'); go('advertiser', 'new'); }}>{t('أكملها', 'Finish it')}</Button>
          </li>
        ))}
      </ul>
      <p className="border-t border-line-soft px-4 py-2.5 text-micro text-muted md:px-5">{t('رأيك اختياري، ويُؤخذ قبل قرار الوكالة.', 'Your opinion is optional, and counts before the agency decides.')}</p>
    </Panel>
  );
}

export function NewButton() {
  const { t, go } = useApp();
  return <Button icon="plus" onClick={() => { startNew(); go('advertiser', 'new'); }}>{t('حملة جديدة', 'New campaign')}</Button>;
}

/** What was spent, what is held, what is left, and what 1,000 views really cost. */
function MoneyStrip({ c }: { c: Mine }) {
  const { t } = useApp();
  const left = c.budget - c.spent - c.reserved;
  const cpm = actualCpm(c.spent, c.views);
  const small = 'text-[19px]';
  const big = 'text-[27px] md:text-[30px]';
  const held = (at: string) => <Key className={at} swatch="bg-blue-300" label={t('محجوز للمراجعة', 'Held for review')}><Money v={c.reserved} className={small} /></Key>;
  const rest = (at: string) => <Key className={at} swatch="bg-line ring-1 ring-inset ring-muted/30" label={t('متبقٍ', 'Left')}><Money v={left} className={small} /></Key>;
  return (
    <section aria-label={t('الميزانية والتكلفة', 'Budget and cost')} className="grid items-start gap-x-10 gap-y-3 border-y border-line py-3.5 md:py-4 xl:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <dl className="mb-3 flex items-end justify-between gap-x-3 sm:gap-x-6">
          <Key swatch="bg-blue-600" label={t('مصروف', 'Spent')}><Money v={c.spent} className={big} /></Key>
          {held('hidden sm:block')}{rest('hidden sm:block')}
          <Key label={t('ميزانية المكافآت', 'Rewards budget')}><Money v={c.budget} className={small} sim /></Key>
        </dl>
        <BudgetBar spent={c.spent} reserved={c.reserved} budget={c.budget} />
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 sm:flex sm:gap-x-9 xl:h-full xl:border-s xl:border-line xl:ps-10">
        {held('sm:hidden')}{rest('sm:hidden')}
        <Key label={t('كلّفك كل ألف مشاهدة', 'A thousand views cost you')}><Money v={cpm} className={cx(small, 'sm:text-[28px] md:text-[30px]')} /></Key>
        <Key label={t('السعر المتفق عليه', 'Agreed rate')}><Money v={c.rate} className={small} /></Key>
        {c.fixed > 0 && <Key label={t('وثابت لكل مقطع مقبول', 'Plus, per accepted clip')}><Money v={c.fixed} className={small} /></Key>}
      </dl>
    </section>
  );
}
function Key({ swatch, label, children, className = '' }: { swatch?: string; label: string; children: React.ReactNode; className?: string }) {
  return <div className={cx('shrink-0', className)}><dt className="flex items-center gap-1.5 whitespace-nowrap text-micro text-muted">{swatch && <span aria-hidden="true" className={cx('size-2.5 rounded-[3px]', swatch)} />}{label}</dt><dd className="leading-8 whitespace-nowrap sm:leading-10">{children}</dd></div>;
}

function PlatformCell({ on, onClick, platform, label, v, share, big = false, note, className = '' }: { on: boolean; onClick: () => void; platform?: Platform; label: string; v: number; share: number; big?: boolean; note?: React.ReactNode; className?: string }) {
  const { t } = useApp();
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cx('relative min-w-0 px-4 py-3 text-start transition-colors duration-150 -outline-offset-3 first:rounded-ss-card last:rounded-se-card md:px-5 [&:not(:first-child)]:border-s [&:not(:first-child)]:border-line max-md:[&:nth-child(2)]:border-s-0 max-md:[&:not(:first-child)]:border-t', on ? 'bg-blue-100' : 'hover:bg-line-soft', className)}>
      <span className={cx('flex items-center gap-1.5 text-micro font-medium', on ? 'text-blue-700' : 'text-muted')}>{platform && <PlatformIcon name={platform} size={13} />}<span className="truncate">{label}</span></span>
      <span className="mt-1 flex items-baseline justify-between gap-2"><Count v={v} className={big ? 'text-[34px]' : 'text-[18px] md:text-[20px] xl:text-[24px]'} />{!big && <Percent v={share} className="hidden text-small text-muted sm:inline" />}</span>
      <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-line"><span className={cx('block h-full rounded-full transition-colors', on ? 'bg-blue-600' : 'bg-blue-300')} style={{ width: `${share}%` }} /></span>
      {note}
      {!big && <span className="sr-only">{t(`${Math.round(share)}٪ من المشاهدات`, `${Math.round(share)}% of views`)}</span>}
    </button>
  );
}
