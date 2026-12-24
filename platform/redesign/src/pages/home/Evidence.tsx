import { useMemo, useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, clip, duhaDaily, formatDay, PLATFORM, readAt, type Platform } from '@/data/demo';
import { useBelow } from '@/pages/campaign/parts';
import { actualCpm, formatAmount, formatCount, rewardFor } from '@/data/rules';
import { BarList, SERIES, TimeColumns } from '@/ui/charts';
import { Icon, PlatformIcon } from '@/ui/icons';
import { BudgetBar, Count, cx, DemoTag, Money, SourceTag } from '@/ui/kit';
import { Poster } from '@/video/viewer';
import { Sum } from './parts';

const PF: Platform[] = ['tiktok', 'instagram', 'youtube'];
const color: Record<Platform, string> = { tiktok: SERIES[0], instagram: SERIES[1], youtube: SERIES[2] };

/** Readings approved before the latest one. The clipper's rewards log shows the same steps for c01. */
const EARLIER: Record<string, { day: string; v: number }[]> = { c01: [{ day: '2026-12-08', v: 160000 }], c02: [{ day: '2026-12-12', v: 97000 }] };

/** What an advertiser really sees: one campaign, its days and platforms, and the origin of any number. */
export function Evidence() {
  const { t, p, lang } = useApp();
  const [only, setOnly] = useState<Platform | null>(null);
  const [id, setId] = useState('c01');
  const narrow = useBelow(64);
  const c = campaign('duha');
  const days = useMemo(() => duhaDaily.map((d) => formatDay(d.day, lang)), [lang]);
  const totals = useMemo(() => Object.fromEntries(PF.map((k) => [k, duhaDaily.reduce((s, d) => s + d[k], 0)])) as Record<Platform, number>, []);
  const series = PF.filter((k) => !only || k === only).map((k) => ({ key: k, label: p(PLATFORM[k]), color: color[k], values: duhaDaily.map((d) => d[k]) }));
  const x = clip(id);
  const log = [{ day: x.postedAt, v: 0 }, ...(EARLIER[id] ?? []), { day: readAt(x).slice(0, 10), v: x.views }];
  return (
    <section className="bg-paper py-14 lg:py-24" aria-label={t('متابعة الحملة', 'Following a campaign')}>
      <div className="shell">
        <h2 data-reveal className="d-1 max-w-[22em]">{t('كل رقم له مصدر، وكل ريال له أثر', 'Every number has a source, every riyal has a trail')}</h2>
        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div data-reveal className="grid content-start gap-5 rounded-stage bg-surface p-5 ring-1 ring-line md:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="d-3">{p(c.name)}</p><p className="text-small text-muted">{t('كما تراها في لوحتك', 'As you see it in your dashboard')}</p></div><DemoTag className="text-muted" /></div>
            <div className="flex flex-wrap items-end gap-x-9 gap-y-3">
              <div><p className="text-micro text-muted">{t('مشاهدات معتمدة', 'Approved views')}</p><Count v={c.views} className="text-[40px] font-black!" /></div>
              <div><p className="text-micro text-muted">{t('تكلفة الألف الفعلية', 'Actual cost per 1,000')}</p><span className="text-[24px]"><Money v={actualCpm(c.spent, c.views)} /></span></div>
              <div className="min-w-[200px] flex-1"><p className="mb-1.5 flex justify-between text-micro text-muted"><span>{t('مصروف من الميزانية', 'Spent of budget')}</span><span><span className="fig text-ink">{formatAmount(c.spent)}</span> / <span className="fig">{formatAmount(c.budget)}</span></span></p><BudgetBar spent={c.spent} reserved={c.reserved} budget={c.budget} /></div>
            </div>
            <TimeColumns days={days} series={series} height={narrow ? 230 : 300} unit={only ? t(`${PLATFORM[only].ar}، مشاهدات معتمدة`, `${PLATFORM[only].en}, approved views`) : t('مشاهدات معتمدة', 'Approved views')} caption={t('المشاهدات المعتمدة يوماً بيوم', 'Approved views day by day')} />
            <div><p className="mb-1 text-micro text-muted">{t('اختر منصة لترى أيامها وحدها', 'Pick a platform to see its days alone')}</p><div className="[&_ul]:sm:grid-cols-3 [&_ul]:sm:gap-2"><BarList active={only} onPick={(k) => setOnly((v) => (v === k ? null : (k as Platform)))} rows={PF.map((k) => ({ key: k, value: totals[k], color: color[k], label: <span className="inline-flex items-center gap-1.5"><PlatformIcon name={k} size={14} />{p(PLATFORM[k])}</span> }))} /></div></div>
          </div>
          <div data-reveal className="grid content-start gap-5 rounded-stage bg-ink p-5 text-surface on-dark md:p-7">
            <p className="d-3">{t('اختر مقطعاً وتتبّع رقمه', 'Pick a clip and trace its number')}</p>
            <div className="grid grid-cols-4 gap-2" role="group" aria-label={t('المقاطع', 'Clips')}>
              {['c01', 'c02', 'c04', 'c07'].map((k) => { const y = clip(k); return <button key={k} type="button" aria-pressed={k === id} aria-label={t(y.title.ar, y.title.en)} onClick={() => setId(k)} className={cx('relative aspect-[3/4] overflow-hidden rounded-control transition-[opacity,box-shadow] duration-200', k === id ? 'ring-3 ring-surface' : 'opacity-55 hover:opacity-90')}><Poster media={y.media} /></button>; })}
            </div>
            <div key={id} className="grid animate-fade gap-4" aria-live="polite">
              <div><p className="font-semibold">{p(x.title)}</p><p className="flex items-center gap-2 text-small text-blue-300"><PlatformIcon name={x.platform} size={14} />{p(PLATFORM[x.platform])}<span dir="ltr">{x.handle}</span></p></div>
              <ol className="relative grid gap-3 ps-6 before:absolute before:inset-y-2 before:start-[7px] before:w-px before:bg-surface/25">
                {log.map((r, i) => { const last = i === log.length - 1; return <li key={i} className="relative flex items-baseline justify-between gap-3"><span aria-hidden="true" className={cx('absolute -start-6 top-1.5 size-[15px] rounded-full border-[3px] border-ink', last ? 'bg-surface' : 'bg-blue-300/70')} /><span className="text-small text-blue-on">{formatDay(r.day, lang)}<span className="block text-micro text-blue-300">{last ? t('آخر قراءة معتمدة', 'Latest approved reading') : i ? t('قراءة معتمدة', 'Approved reading') : t('نُشر المقطع', 'Clip posted')}</span></span>{i > 0 && <span className={cx('fig', last ? 'text-[24px]' : 'text-[17px] text-blue-on')}>{formatCount(r.v)}</span>}</li>; })}
              </ol>
              <SourceTag source={x.source} at={readAt(x)} className="text-blue-on!" />
              <p className="border-t border-surface/18 pt-4 text-[16px]"><Sum>{`${formatCount(x.views)} ÷ 1,000 × ${formatAmount(c.rate)}`}</Sum></p>
              <p className="-mt-2 text-[34px] leading-none"><Money v={rewardFor(x.views, c).total} className="font-black!" sim /></p>
              <p className="flex gap-2 text-micro text-blue-300"><Icon name="shield" size={16} />{t('تُحتسب الزيادة بين قراءتين فقط، فلا تُدفع مشاهدة مرتين.', 'Only the increase between two readings counts, so no view is paid for twice.')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
