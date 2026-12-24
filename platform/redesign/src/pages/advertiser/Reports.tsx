import { useState } from 'react';
import { useApp } from '@/app/state';
import { clipReward, formatDay, PLATFORM, readAt } from '@/data/demo';
import { actualCpm } from '@/data/rules';
import { SERIES, TimeColumns } from '@/ui/charts';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Button, Count, cx, Money, Percent, PlatformTag, Segmented, Select, SourceTag, useDemoAction } from '@/ui/kit';
import { ScreenHead } from '@/shell/PanelShell';
import { ClipThumb } from '@/video/viewer';
import { NewButton } from './Overview';
import { CampaignStill, MoreLink, N, ReadLine, useDays } from './parts';
import { byPlatform, daily, find, lastRead, myClips, set, useStore, type Mine } from './store';

/** Figures line up on their last digit in both reading directions. */
export const num = 'ps-5 text-start ltr:text-end';
const RUNNING = ['duha', 'summer'], FINAL = ['khobar'];
const MONTHS = [{ id: 'm-12', ar: 'ديسمبر 2026', en: 'December 2026', of: ['duha', 'summer'], open: true }, { id: 'm-10', ar: 'أكتوبر 2026', en: 'October 2026', of: ['khobar'], open: false }];

export function Reports() {
  const { t, p, lang } = useApp();
  const { report } = useStore();
  const demo = useDemoAction();
  const month = MONTHS.find((m) => m.id === report);
  const c = find(month ? 'duha' : report);
  const pick = (id: string) => set({ report: id });
  const settled = c.status === 'settled';
  const item = (id: string, label: string, note: string, still?: Mine) => (
    <li key={id}>
      <button type="button" aria-pressed={report === id} onClick={() => pick(id)} className={cx('flex w-full items-center gap-3 rounded-control px-2 py-2 text-start transition-colors', report === id ? 'bg-blue-100' : 'hover:bg-line-soft')}>
        {still ? <CampaignStill c={still} className="h-13 w-[30px]" /> : <span aria-hidden="true" className="grid h-13 w-[30px] shrink-0 place-items-center text-muted"><Icon name="calendar" size={20} /></span>}
        <span className="min-w-0"><span className={cx('block truncate text-small font-semibold', report === id && 'text-blue-700')}>{label}</span><span className="block truncate text-micro text-muted">{note}</span></span>
      </button>
    </li>
  );
  const soFar = t('حتى الآن', 'So far');
  return (
    <>
      <ScreenHead title={t('التقارير', 'Reports')} lead={<span className="max-sm:hidden">{t('المشاهدات من قراءات معتمدة، والمبالغ من الدفتر المالي.', 'Views come from approved readings, amounts from the ledger.')}</span>} actions={<NewButton />} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_248px]">
        <div className="xl:hidden">
          <Select aria-label={t('اختر التقرير', 'Choose a report')} value={report} onChange={(e) => pick(e.target.value)}>
            <optgroup label={t('تقارير الحملات', 'Campaign reports')}>{[...RUNNING, ...FINAL].map((id) => <option key={id} value={id}>{p(find(id).name)}</option>)}</optgroup>
            <optgroup label={t('تقارير شهرية', 'Monthly reports')}>{MONTHS.map((m) => <option key={m.id} value={m.id}>{p(m)}</option>)}</optgroup>
          </Select>
        </div>

        <article className="min-w-0 rounded-card bg-surface ring-1 ring-line" aria-label={month ? p(month) : p(c.name)}>
          <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line-soft p-4 md:p-6 md:pb-5">
            {!month && <CampaignStill c={c} className="h-16 w-10" />}
            <div className="min-w-0 flex-1">
              <p className="text-micro font-semibold text-blue-700">{month ? (month.open ? t('تقرير شهري حتى الآن', 'Monthly report so far') : t('تقرير شهري', 'Monthly report')) : settled ? t('التقرير الختامي', 'Final report') : t('تقرير حتى الآن', 'Report so far')}</p>
              <h2 className="d-3 mt-0.5">{month ? p(month) : p(c.name)}</h2>
              <p className="text-micro text-muted">{month ? (month.open ? t('قد تتغيّر الأرقام حتى نهاية الشهر.', 'Figures may change until the month ends.') : t('أُقفل الشهر.', 'The month is closed.')) : settled ? `${t('سُوّيت الحملة ', 'Settled on ')}${formatDay(c.settledAt!, lang, true)}` : t('قد تتغيّر الأرقام حتى تُسوّى الحملة.', 'Figures may change until the campaign is settled.')}</p>
            </div>
            <Button v="secondary" s="sm" icon="upload" className="max-md:h-11 max-md:w-full [&_svg]:rotate-180" onClick={() => demo('هذا الزر يفتح نافذة الطباعة لحفظ التقرير PDF.', 'This button opens the print window to save the report as a PDF.')}>{t('اطبع أو احفظ PDF', 'Print or save a PDF')}</Button>
          </header>
          {month ? <MonthSheet ids={month.of} /> : <Sheet key={c.id} c={c} />}
        </article>

        <nav aria-label={t('التقارير', 'Reports')} className="hidden xl:block">
          <h2 className="px-2 pb-1 text-micro font-semibold text-muted">{t('تقارير الحملات', 'Campaign reports')}</h2>
          <ul className="grid gap-0.5">{RUNNING.map((id) => item(id, p(find(id).name), soFar, find(id)))}{FINAL.map((id) => item(id, p(find(id).name), `${t('ختامي، ', 'Final, ')}${formatDay(find(id).settledAt!, lang)}`, find(id)))}</ul>
          <h2 className="mt-4 border-t border-line px-2 pt-4 pb-1 text-micro font-semibold text-muted">{t('تقارير شهرية', 'Monthly reports')}</h2>
          <ul className="grid gap-0.5">{MONTHS.map((m) => item(m.id, p(m), m.open ? soFar : t('مكتمل', 'Complete')))}</ul>
        </nav>
      </div>
    </>
  );
}

function Headline({ views, cpm, rate, read }: { views: number; cpm: number; rate?: number; read: string }) {
  const { t } = useApp();
  return (
    <div><p className="flex flex-wrap items-end gap-x-10 gap-y-3">
      <span><Count v={views} className="text-[44px] leading-none! md:text-[60px]" /><span className="mt-1 block text-small text-muted">{t('مشاهدة معتمدة', 'approved views')}</span></span>
      <span><Money v={cpm} className="text-[26px] leading-none! md:text-[34px]" /><span className="mt-1 block text-small text-muted">{t('كلفة الألف الفعلية', 'actual cost per 1,000')}{rate !== undefined && <>{t('، والمتفق عليه ', ', agreed ')}<Money v={rate} /></>}</span></span>
    </p><ReadLine at={read} className="mt-3" /></div>
  );
}

function Sheet({ c }: { c: Mine }) {
  const { t, p, lang, href } = useApp();
  const span = useDays();
  const [mode, setMode] = useState<'day' | 'sum'>('day');
  const totals = byPlatform(c.id);
  const days = daily[c.id] ?? [];
  const values = (k: 'tiktok' | 'instagram' | 'youtube') => { let a = 0; return days.map((d) => (mode === 'day' ? d[k] : (a += d[k]))); };
  const top = myClips.filter((x) => x.campaign === c.id && x.status === 'approved').sort((a, b) => b.views - a.views).slice(0, 5);
  /** The fixed part is per clip, so it is named apart and not spread over platforms. */
  const fixedPart = c.fixed * c.accepted;
  const facts: [string, React.ReactNode][] = [
    [t('صُرف مكافآت', 'Spent on rewards'), <Money key="a" v={c.spent} className="text-[19px]" sim />],
    [t('من ميزانية', 'Of a budget of'), <Money key="b" v={c.budget} className="text-[19px]" />],
    [t('مقاطع مقبولة', 'Accepted clips'), <span key="c"><Count v={c.accepted} className="text-[19px]" /> <span className="text-micro text-muted">{t('من ', 'of ')}<span className="fig">{c.submitted}</span></span></span>],
    [t('كليبرز شاركوا', 'Clippers who took part'), <Count key="d" v={c.clippers} className="text-[19px]" />],
    [t('مدة الحملة', 'Dates'), <span key="e" className="text-small font-medium">{span(c.startsAt, c.endsAt)}</span>],
  ];
  return (
    <div className="grid gap-7 p-4 md:p-6">
      <Headline views={c.views} cpm={actualCpm(c.spent, c.views)} rate={c.rate} read={lastRead(c)} />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line-soft py-4 md:flex md:flex-wrap md:justify-between">
        {facts.map(([k, v]) => <div key={k}><dt className="text-micro text-muted">{k}</dt><dd className="mt-0.5">{v}</dd></div>)}
      </dl>

      <section className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="d-4">{t('كيف جاءت المشاهدات', 'How the views came in')}</h3><Segmented value={mode} onChange={setMode} label={t('طريقة العرض', 'View')} options={[{ v: 'day', label: t('يومياً', 'Per day') }, { v: 'sum', label: t('تراكمياً', 'Running total') }]} /></div>
        <div className="[&_svg]:overflow-visible"><TimeColumns height={196} days={days.map((d) => formatDay(d.day, lang))} unit={t('مشاهدات معتمدة', 'Approved views')} caption={mode === 'day' ? t('المشاهدات المعتمدة يومياً', 'Approved views per day') : t('المشاهدات المعتمدة تراكمياً', 'Approved views, running total')}
          series={c.platforms.map((k, i) => ({ key: k, label: p(PLATFORM[k]), color: SERIES[i as 0 | 1 | 2], values: values(k) }))} /></div>
      </section>

      <section>
        <h3 className="d-4 mb-1">{t('بحسب المنصة', 'By platform')}</h3>
        <table className="w-full text-small">
          <thead className="text-micro text-muted"><tr className="[&>th]:py-2 [&>th]:font-semibold"><th scope="col" className="text-start">{t('المنصة', 'Platform')}</th><th scope="col" className="hidden w-[38%] text-start sm:table-cell">{t('الحصة', 'Share')}</th><th scope="col" className={num}>{t('المشاهدات', 'Views')}</th><th scope="col" className={num}>{t('صُرف بالمشاهدة', 'Spent by views')}</th></tr></thead>
          <tbody>
            {c.platforms.map((k, i) => (
              <tr key={k} className="border-t border-line-soft">
                <th scope="row" className="py-2.5 text-start font-medium"><span className="inline-flex items-center gap-2"><PlatformIcon name={k} size={15} />{p(PLATFORM[k])}</span></th>
                <td className="hidden pe-8 sm:table-cell"><span className="flex items-center gap-3"><span className="h-2 flex-1 overflow-hidden rounded-full bg-line-soft"><span className="block h-full rounded-full" style={{ width: `${(totals[k] / c.views) * 100}%`, background: SERIES[i as 0 | 1 | 2] }} /></span><Percent v={(totals[k] / c.views) * 100} className="w-9 text-muted" /></span></td>
                <td className={num}><Count v={totals[k]} className="text-[16px]" /></td>
                <td className={num}><Money v={Math.floor((totals[k] * c.rate) / 1000)} className="text-[16px]" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {fixedPart > 0 && <p className="border-t border-line-soft pt-2.5 text-small text-muted">{t('ومكافآت ثابتة عن ', 'Plus fixed rewards for ')}<N n={c.accepted} noun="clip" />{t(': ', ': ')}<Money v={fixedPart} className="text-ink" /></p>}
      </section>

      {top.length > 0 ? (
        <section>
          <div className="mb-1 flex items-baseline justify-between"><h3 className="d-4">{top.length > 1 ? t('أعلى المقاطع', 'Best clips') : t('أعلى مقطع', 'Best clip')}</h3><MoreLink href={href('advertiser', 'clips')} onClick={() => set({ clipCampaign: c.id as 'duha' })}>{t('كل المقاطع', 'All clips')}</MoreLink></div>
          <table className="block w-full text-small md:table">
            <thead className="hidden text-micro text-muted md:table-header-group"><tr className="[&>th]:py-2 [&>th]:font-semibold"><th scope="col" className="text-start">{t('المقطع', 'Clip')}</th><th scope="col" className="text-start">{t('المنصة', 'Platform')}</th><th scope="col" className={num}>{t('المشاهدات المعتمدة', 'Approved views')}</th><th scope="col" className={num}>{t('صُرف عليه', 'Spent on it')}</th><th scope="col" className="ps-8 text-start">{t('المصدر', 'Source')}</th></tr></thead>
            <tbody className="block md:table-row-group">
              {top.map((x) => (
                <tr key={x.id} className="grid grid-cols-[40px_1fr_auto] items-center gap-x-3 border-t border-line-soft py-2.5 md:table-row md:py-0 [&>td]:md:py-2">
                  <th scope="row" className="contents text-start font-normal md:table-cell md:py-2 md:pe-5"><span className="contents md:flex md:items-center md:gap-3"><ClipThumb x={x} list={top.map((y) => y.id)} audience="advertiser" glyph="sm" className="row-span-2 w-10 shrink-0 md:w-9" /><span className="min-w-0"><span className="line-clamp-2 font-semibold md:line-clamp-3">{p(x.title)}</span><span dir="ltr" className="block text-micro text-muted rtl:text-right">{x.handle}</span></span></span></th>
                  <td className="hidden md:table-cell"><PlatformTag name={x.platform} className="text-muted [&>span]:max-xl:sr-only" /></td>
                  <td className={cx('max-md:text-end', num)}><Count v={x.views} className="text-[16px]" /></td>
                  <td className={cx('col-start-3 text-muted max-md:text-end md:text-ink', num)}><Money v={clipReward(x).total} className="md:text-[16px]" /></td>
                  <td className="col-start-2 row-start-2 md:min-w-[176px] md:ps-8"><SourceTag source={x.source} at={readAt(x)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : <p className="border-t border-line-soft pt-4 text-small text-muted">{t('مقاطع هذه الحملة غير معروضة في المعاينة.', 'This campaign’s clips are not part of the preview.')}</p>}
      <p className="flex items-center gap-2 border-t border-line-soft pt-3 text-micro text-muted"><Icon name="check" size={15} className="text-ok-fg" /><span>{t('مطابق للدفتر المالي: ', 'Matches the ledger: ')}<Money v={c.spent} /></span></p>
    </div>
  );
}

function MonthSheet({ ids }: { ids: string[] }) {
  const { t, p } = useApp();
  const rows = ids.map(find);
  const views = rows.reduce((a, x) => a + x.views, 0), spent = rows.reduce((a, x) => a + x.spent, 0);
  return (
    <div className="grid gap-7 p-4 md:p-6">
      <Headline views={views} cpm={actualCpm(spent, views)} read={lastRead(rows[0]!)} />
      <table className="w-full text-small">
        <thead className="text-micro text-muted"><tr className="[&>th]:py-2 [&>th]:font-semibold"><th scope="col" className="text-start">{t('الحملة', 'Campaign')}</th><th scope="col" className={num}>{t('المشاهدات المعتمدة', 'Approved views')}</th><th scope="col" className={num}>{t('صُرف مكافآت', 'Spent on rewards')}</th><th scope="col" className={cx('hidden sm:table-cell', num)}>{t('كلفة الألف الفعلية', 'Actual cost per 1,000')}</th></tr></thead>
        <tbody>{rows.map((c) => (
          <tr key={c.id} className="border-t border-line-soft">
            <th scope="row" className="py-2.5 text-start font-normal"><button type="button" onClick={() => set({ report: c.id })} className="flex items-center gap-3 text-start font-semibold hover:text-blue-700"><CampaignStill c={c} className="h-16 w-9" />{p(c.name)}</button></th>
            <td className={num}><Count v={c.views} className="text-[16px]" /></td><td className={num}><Money v={c.spent} className="text-[16px]" /></td><td className={cx('hidden sm:table-cell', num)}><Money v={actualCpm(c.spent, c.views)} className="text-[16px]" /></td>
          </tr>
        ))}</tbody>
        <tfoot><tr className="border-t-2 border-ink font-semibold"><th scope="row" className="py-3 text-start">{t('الإجمالي', 'Total')}</th><td className={num}><Count v={views} className="text-[17px]" /></td><td className={num}><Money v={spent} className="text-[17px]" sim /></td><td className={cx('hidden sm:table-cell', num)}><Money v={actualCpm(spent, views)} className="text-[17px]" /></td></tr></tfoot>
      </table>
    </div>
  );
}
