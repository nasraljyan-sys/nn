import { useState } from 'react';
import { parseAmountToHalalas } from '@/data/rules';
import { useApp } from '@/app/state';
import type { Campaign } from '@/data/demo';
import { formatAmount, formatCount, rewardFor } from '@/data/rules';
import { Input, Money } from '@/ui/kit';
import { Formula, Txt } from './parts';

/** What a number of approved views would come to under this campaign's written terms. An estimate, never a promise. */
export function Calculator({ c }: { c: Campaign }) {
  const { t } = useApp();
  const fixed = c.model === 'hybrid' ? c.fixed : 0;
  const capAt = Math.ceil(((c.clipCap - fixed) * 1000) / c.rate);
  const max = Math.ceil((capAt * 1.15) / 10000) * 10000;
  const [views, setViews] = useState(30000);
  const [text, setText] = useState('30,000');
  const set = (v: number) => { setViews(v); setText(formatCount(v)); };
  const type = (s: string) => {
    setText(s);
    const h = parseAmountToHalalas(s); // reads Latin and Arabic-Indic digits, with or without separators
    if (h !== null && h % 100 === 0) setViews(Math.min(h / 100, 99_999_999));
  };
  const r = rewardFor(views, c);
  const pct = Math.min(100, (views / max) * 100);
  const spot = (v: number) => ({ insetInlineStart: `calc(13px + (100% - 26px) * ${v / max})` });
  const says = r.belowMin
    ? (fixed ? t(`أقل من ${formatCount(c.minViews)} مشاهدة: يُحتسب المبلغ الثابت فقط.`, `Below ${formatCount(c.minViews)} views: only the fixed amount counts.`) : t(`أقل من ${formatCount(c.minViews)} مشاهدة: لا مكافأة. عند بلوغها تُحتسب المشاهدات كلها.`, `Below ${formatCount(c.minViews)} views: no reward. Once reached, every view counts.`))
    : r.capped || r.total === c.clipCap ? t(`بلغ سقف المقطع ${formatAmount(c.clipCap)}. ما زاد من المشاهدات لا يُضاف.`, `At the clip cap of ${formatAmount(c.clipCap)}. Further views add nothing.`)
      : null;
  return (
    <section aria-label={t('حاسبة المكافأة', 'Reward calculator')} className="@container rounded-control bg-paper px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3"><h3 className="d-4">{t('كم تكون المكافأة؟', 'What would the reward be?')}</h3><p className="text-micro font-semibold text-muted">{t('تقدير، لا وعد بأرباح', 'An estimate, not a promise')}</p></div>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <label className="grid gap-1 text-micro text-muted">{t('مشاهدات معتمدة', 'Approved views')}
          <Input inputMode="numeric" dir="ltr" value={text} onChange={(e) => type(e.target.value)} onBlur={() => setText(formatCount(views))} className="fig h-11 max-w-[150px] text-[19px] font-extrabold" />
        </label>
        <output aria-live="polite" className="text-end"><Money v={r.total} className="text-[32px]" /></output>
      </div>
      <div className="relative mt-1">
        <input type="range" min={0} max={max} step={1000} value={Math.min(views, max)} onChange={(e) => set(+e.target.value)} aria-label={t('عدد المشاهدات المعتمدة', 'Number of approved views')} aria-valuetext={t(`${formatCount(views)} مشاهدة`, `${formatCount(views)} views`)}
          style={{ '--track': `linear-gradient(to var(--fill-to), var(--color-blue-600) ${pct}%, var(--color-line) ${pct}%)`, '--fill-to': t('left', 'right') } as React.CSSProperties} />
        <div className="relative -mt-3 h-7 text-micro text-muted" aria-hidden="true">
          <Mark style={spot(c.minViews)} label={t('الأدنى', 'Min')} v={formatCount(c.minViews)} edge />
          <Mark style={spot(capAt)} label={t('يبلغ السقف عند', 'Cap hit at')} v={formatCount(capAt)} />
        </div>
      </div>
      <p className="mt-1.5 flex min-h-6 flex-wrap items-center gap-x-3 text-small">
        {r.belowMin || r.capped ? null : <Formula views={views} terms={c} fixed={fixed} total={r.total} />}
        {says && <span role="status" className={r.belowMin ? 'font-semibold text-wait-fg' : 'font-semibold text-blue-700'}><Txt>{says}</Txt></span>}
      </p>
    </section>
  );
}
function Mark({ style, label, v, edge = false }: { style: React.CSSProperties; label: string; v: string; edge?: boolean }) {
  return <span className="absolute top-0 flex flex-col" style={style}><span className="h-1.5 w-px bg-muted/60" /><span className={edge ? '-ms-1 whitespace-nowrap' : 'whitespace-nowrap ltr:-translate-x-1/2 rtl:translate-x-1/2'}>{label} <span className="fig">{v}</span></span></span>;
}
