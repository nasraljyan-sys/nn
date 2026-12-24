import { useState } from 'react';
import { useApp } from '@/app/state';
import { get, set, startNew } from '@/pages/advertiser/store';
import { clipsAr } from '@/pages/campaign/parts';
import { arrival } from '@/pages/clipper/store';
import { campaigns, clips } from '@/data/demo';
import { formatAmount, formatCount, parseAmountToHalalas, rewardFor, viewsCovered } from '@/data/rules';
import { buttonClass, cx, DemoTag, Dialog, Input, Segmented } from '@/ui/kit';
import { poster } from '@/video/player';
import { Sum } from './base';

const tiles = clips.filter((c) => c.status === 'approved').map((c) => c.media);
const track = (v: number, min: number, max: number, rtl: boolean) => ({ '--track': `linear-gradient(to ${rtl ? 'left' : 'right'}, var(--color-blue-600) ${((v - min) / (max - min)) * 100}%, var(--color-line) 0)` }) as React.CSSProperties;

/** «احسب ميزانيتك»: the calculator, opened from the pricing table. */
export function CalculatorDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useApp();
  return <Dialog open={open} onClose={onClose} title={t('احسبها قبل أن تبدأ', 'Work it out before you start')} wide><Calculator onLeave={onClose} /></Dialog>;
}

/** `onLeave` runs when one of its links takes the reader to another screen. */
export function Calculator({ onLeave }: { onLeave?: () => void }) {
  const { t } = useApp();
  const [who, setWho] = useState<'brand' | 'clipper'>('brand');
  return (
    <div className="-m-5">
      <div className="border-b border-line-soft px-5 py-3 md:px-7"><Segmented value={who} onChange={setWho} label={t('من أنت؟', 'Who are you?')} options={[{ v: 'brand', label: t('أنا معلن', 'I advertise') }, { v: 'clipper', label: t('أنا كليبر', 'I’m a clipper') }]} className="max-sm:flex max-sm:*:flex-1" /></div>
      <div key={who} className="animate-fade">{who === 'brand' ? <Brand onLeave={onLeave} /> : <Clipper onLeave={onLeave} />}</div>
    </div>
  );
}

function Range({ label, value, onChange, min, max, step, show, hint }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; show: React.ReactNode; hint?: string }) {
  const { dir } = useApp();
  return (
    <label className="grid gap-0.5">
      <span className="flex items-baseline justify-between gap-3"><span className="text-[15px] font-semibold">{label}</span><span className="text-[19px]">{show}</span></span>
      <input type="range" min={min} max={max} step={step} value={Math.min(max, value)} onChange={(e) => onChange(+e.target.value)} style={track(Math.min(max, value), min, max, dir === 'rtl')} />
      {hint && <span className="-mt-1 text-micro text-muted">{hint}</span>}
    </label>
  );
}
const Sar = ({ v }: { v: number }) => { const { t } = useApp(); return <span className="inline-flex items-baseline gap-1"><span className="fig">{formatAmount(v)}</span><span className="text-[13px] text-muted">{t('ر.س', 'SAR')}</span></span>; };

function Brand({ onLeave }: { onLeave?: () => void }) {
  const { t, href, dir } = useApp();
  const [budget, setBudget] = useState(1000000);
  const [typed, setTyped] = useState<string | null>(null);
  const [rate, setRate] = useState(500);
  const [avg, setAvg] = useState(50000);
  const views = viewsCovered(budget, rate);
  const count = Math.floor(views / avg);
  const shown = Math.min(count, 60);
  const bad = typed !== null && parseAmountToHalalas(typed) === null;
  return (
    <div className="grid bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr]">
      <div className="grid content-start gap-6 p-5 max-lg:row-start-2 md:p-7 lg:row-span-2 lg:content-between">
        <div className="grid gap-1.5">
          <label htmlFor="calc-budget" className="text-[15px] font-semibold">{t('ميزانية المكافآت', 'Rewards budget')}</label>
          <span className="relative"><Input id="calc-budget" inputMode="decimal" dir="ltr" value={typed ?? formatAmount(budget)} aria-invalid={bad || undefined} aria-describedby="calc-budget-n" onChange={(e) => { setTyped(e.target.value); const h = parseAmountToHalalas(e.target.value); if (h !== null) setBudget(h); }} onBlur={() => setTyped(null)} className="fig h-14! text-[26px]!" /><span className="absolute inset-y-0 right-4 grid place-items-center text-small text-muted">{t('ر.س', 'SAR')}</span></span>
          <input type="range" aria-label={t('ميزانية المكافآت', 'Rewards budget')} min={100000} max={5000000} step={50000} value={Math.max(100000, Math.min(5000000, budget))} onChange={(e) => { setTyped(null); setBudget(+e.target.value); }} style={track(Math.max(100000, Math.min(5000000, budget)), 100000, 5000000, dir === 'rtl')} />
          <p id="calc-budget-n" className={cx('-mt-1 text-micro', bad ? 'font-semibold text-no-fg' : 'text-muted')}>{bad ? t('اكتب مبلغاً مثل 10,000 أو 1240.50', 'Type an amount such as 10,000 or 1240.50') : t('لا تشمل رسوم الإدارة ولا الضريبة.', 'Management fee and tax are not included.')}</p>
        </div>
        <Range label={t('سعر الألف مشاهدة', 'Rate per 1,000 views')} value={rate} onChange={setRate} min={200} max={1500} step={25} show={<Sar v={rate} />} hint={t('مثال تغيّره بنفسك. السعر الفعلي يُكتب في عرض حملتك.', 'An example you can change. The actual rate is written in your campaign’s quote.')} />
        <Range label={t('متوسط مشاهدات المقطع', 'Average views per clip')} value={avg} onChange={setAvg} min={5000} max={250000} step={5000} show={<span className="fig">{formatCount(avg)}</span>} hint={t('افتراض منك، لا توقّع منا.', 'Your assumption, not our forecast.')} />
      </div>
      <div aria-live="polite" className="on-dark z-10 bg-blue-600 p-5 pb-4 text-surface max-lg:sticky max-lg:top-0 md:p-7 md:pb-4">
          <p className="text-[15px] font-semibold text-blue-on">{t('مشاهدات معتمدة تغطيها هذه الميزانية', 'Approved views this budget covers')}</p>
          <p className="@container mt-1 leading-none"><span className="fig leading-none! font-black!" style={{ fontSize: `min(clamp(40px, 5vw, 66px), ${(160 / formatCount(views).length).toFixed(1)}cqi)` }}>{formatCount(views)}</span></p>
          <p className="mt-3 text-[16px] text-blue-on"><Sum>{`${formatAmount(budget)} ÷ ${formatAmount(rate)} × 1,000`}</Sum></p>
      </div>
      <div className="on-dark grid content-between gap-6 bg-blue-600 p-5 pt-4 text-surface md:p-7 md:pt-4">
        <div>
          <p className="mb-3 text-[15px]">{count === 0 ? t('أقل من مقطع واحد بهذا المتوسط', 'Less than one clip at this average') : <>{t('ما يعادل', 'About')} <strong className="font-display text-[22px] font-extrabold">{t(clipsAr(count), `${formatCount(count)} ${count === 1 ? 'clip' : 'clips'}`)}</strong> {t('بهذا المتوسط', 'at this average')}</>}</p>
          <div aria-hidden="true" className={cx('grid auto-rows-max grid-cols-[repeat(auto-fill,minmax(30px,1fr))] content-start gap-1 overflow-hidden max-md:max-h-[118px] md:h-[196px] md:grid-cols-[repeat(auto-fill,minmax(25px,1fr))]')}>
            {Array.from({ length: shown }, (_, i) => <span key={i} className="aspect-[9/16] animate-fade overflow-hidden rounded-[4px] bg-blue-700"><img src={poster(tiles[(i * 5) % tiles.length]!)} alt="" loading="lazy" className="size-full object-cover" /></span>)}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-surface/25 pt-5"><p className="max-w-[38ch] text-small text-blue-on">{t('تقدير حسابي. لا نعدك بعدد مشاهدات، وما لا يتحقق لا تدفع عليه.', 'An arithmetic estimate. We promise no view count, and you do not pay for what does not happen.')}</p><a href={href('advertiser', 'new')} onClick={() => { startNew(); set({ form: { ...get().form, budget: formatAmount(budget).replace(/\.00$/, ''), rate } }); onLeave?.(); }} className={buttonClass('white', 'lg')}>{t('ابدأ بهذه الميزانية', 'Start with this budget')}</a></div>
      </div>
    </div>
  );
}

function Clipper({ onLeave }: { onLeave?: () => void }) {
  const { t, p, href } = useApp();
  const [id, setId] = useState('duha');
  const [views, setViews] = useState(60000);
  const c = campaigns.find((x) => x.id === id)!;
  const r = rewardFor(views, c);
  const max = 300000;
  const capViews = c.clipCap ? Math.ceil(((c.clipCap - (c.model === 'hybrid' ? c.fixed : 0)) * 1000) / c.rate) : max;
  const pos = (v: number) => Math.min(100, (v / max) * 100);
  return (
    <div className="grid bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr]">
      <div className="grid content-start gap-6 p-5 max-lg:row-start-2 md:p-7 lg:row-span-2">
        <fieldset className="min-w-0"><legend className="mb-2 flex w-full items-center justify-between gap-3 text-[15px] font-semibold">{t('الحملة', 'Campaign')}<DemoTag className="text-muted" /></legend>
          <div className="grid grid-cols-3 gap-2">{campaigns.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className={cx('relative aspect-square overflow-hidden rounded-control bg-ink text-start transition-shadow', x.id === id ? 'ring-3 ring-blue-600 ring-offset-2 ring-offset-surface' : '')}>
              <img src={poster(x.media)} alt="" loading="lazy" className={cx('absolute inset-0 size-full object-cover transition-opacity', x.id === id ? '' : 'opacity-75')} /><span className="absolute inset-x-0 bottom-0 bg-ink/78 px-2 py-1.5 text-[12px] leading-tight font-semibold text-surface">{p(x.name)}</span>
            </button>))}</div>
        </fieldset>
        <Range label={t('مشاهدات معتمدة لمقطعك', 'Approved views on your clip')} value={views} onChange={setViews} min={0} max={max} step={1000} show={<span className="fig">{formatCount(views)}</span>} />
      </div>
      <div aria-live="polite" className="on-dark z-10 bg-ink p-5 pb-4 text-surface max-lg:sticky max-lg:top-0 md:p-7 md:pb-4">
          <p className="text-[15px] font-semibold text-blue-on">{t('مكافأة هذا المقطع', 'Reward for this clip')}</p>
          <p className="mt-1 flex items-baseline gap-2"><span className="fig text-[clamp(40px,5vw,66px)] leading-none font-black!">{formatAmount(r.total)}</span><span className="text-[18px] text-blue-on">{t('ر.س', 'SAR')}</span></p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[15px] text-blue-on">{r.belowMin ? t(`لم تبلغ الحد الأدنى: ${formatCount(c.minViews)} مشاهدة`, `Below the minimum of ${formatCount(c.minViews)} views`) : <><Sum className="text-[16px]">{`${formatCount(views)} ÷ 1,000 × ${formatAmount(c.rate)}${r.fixed > 0 ? ` + ${formatAmount(r.fixed)}` : ''}`}</Sum>{r.fixed > 0 && <span>{t(`منها ${formatAmount(r.fixed)} ثابتة لكل مقطع`, `including ${formatAmount(r.fixed)} fixed per clip`)}</span>}{r.capped && <span className="rounded-chip bg-surface/14 px-2 py-0.5 font-semibold text-surface">{t('وصلت سقف المقطع', 'Clip cap reached')}</span>}</>}</p>
      </div>
      <div className="on-dark grid content-between gap-8 bg-ink p-5 pt-4 text-surface md:p-7 md:pt-4">
        <div aria-hidden="true" className="relative pt-7 pb-9">
          <div className="h-5 overflow-hidden rounded-full bg-surface/14"><div className={cx('h-full rounded-full transition-[width] duration-200', r.belowMin ? 'bg-blue-300/60' : 'bg-blue-600')} style={{ width: `${pos(views)}%` }} /></div>
          {[{ v: c.minViews, l: t('الحد الأدنى', 'Minimum'), up: true }, ...(capViews < max ? [{ v: capViews, l: t('سقف المقطع', 'Clip cap'), up: false }] : [])].map((m) => <span key={m.l} className="absolute inset-y-0" style={{ insetInlineStart: `${pos(m.v)}%` }}><span className="absolute top-6 h-7 w-0.5 bg-surface" /><span className={cx('absolute whitespace-nowrap text-micro text-blue-on', m.up ? 'top-0' : 'bottom-0')}>{m.l} <span className="fig text-surface">{formatCount(m.v)}</span></span></span>)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-surface/18 pt-5"><p className="max-w-[40ch] text-small text-blue-on">{t('تقدير، لا وعد بأرباح. تُحتسب المكافأة على ما يُعتمد من مشاهدات، وتتاح للسحب بعد مدة انتظار مكتوبة في الحملة.', 'An estimate, not a promise of income. The reward counts approved views only, and can be withdrawn after the hold period written in the campaign.')}</p><a href={id === 'duha' ? href('campaign', 'clipper') : href('clipper', 'campaigns')} onClick={() => { arrival.id = id; onLeave?.(); }} className={buttonClass('white', 'lg')}>{t('اقرأ شروط الحملة', 'Read the campaign terms')}</a></div>
      </div>
    </div>
  );
}
