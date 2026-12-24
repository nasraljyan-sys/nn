import { useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useApp } from '@/app/state';
import { duhaDaily, formatDay, formatStamp, LAST_READ, PLATFORM, type Pair, type Platform } from '@/data/demo';
import { actualCpm } from '@/data/rules';
import { BarList, SERIES, TimeColumns } from '@/ui/charts';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Badge, BudgetBar, Button, Count, cx, Dialog, Field, Money, Panel, PlatformTag, Tag, Textarea, useDemoAction } from '@/ui/kit';
import { Clips, type ClipFilter, type ClipMode } from './Clips';
import { arCount, daysAr, daysLeft, DUHA, Expand, Fact, Rules, useBelow } from './parts';

const ORDER: Platform[] = ['tiktok', 'instagram', 'youtube'];
const total = (k: Platform) => duhaDaily.reduce((s, d) => s + d[k], 0);
const TOTAL = Object.fromEntries(ORDER.map((k) => [k, total(k)])) as Record<Platform, number>;
const left = DUHA.budget - DUHA.spent - DUHA.reserved;
const pct = (v: number) => Math.round((v / DUHA.budget) * 100);

export interface PauseRequest { note: string }

export function AdvertiserView({ filter, setFilter, mode, setMode, opinions, setOpinion, pause, askPause }: {
  filter: ClipFilter; setFilter: (f: ClipFilter) => void; mode: ClipMode; setMode: (m: ClipMode) => void; opinions: Record<string, 'like' | 'dislike'>; setOpinion: (id: string, v: 'like' | 'dislike') => void; pause: PauseRequest | null; askPause: () => void;
}) {
  const [platform, setPlatform] = useState<Platform | null>(null);
  return (
    <>
      <Budget />
      <div className="shell grid gap-10 py-8 md:gap-12 md:py-10">
        <Performance platform={platform} setPlatform={setPlatform} />
        <Clips platform={platform} setPlatform={setPlatform} filter={filter} setFilter={setFilter} mode={mode} setMode={setMode} opinions={opinions} setOpinion={setOpinion} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14"><Brief /><History pause={pause} askPause={askPause} /></div>
      </div>
    </>
  );
}

/* ── Money: one line, whole width, under the stage ───────────────────────── */
function Budget() {
  const { t, lang } = useApp();
  const cpm = actualCpm(DUHA.spent, DUHA.views);
  const part = (label: string, v: number, swatch: string, strong = false) => (
    <div className={cx('min-w-0', strong && 'col-span-2 md:col-span-1')}>
      <dt className="flex items-center gap-1.5 text-micro text-muted"><span aria-hidden="true" className={cx('size-2.5 shrink-0 rounded-[3px]', swatch)} />{label}<span className="fig">{pct(v)}%</span></dt>
      <dd className="mt-0.5"><Money v={v} className={strong ? 'text-[24px] md:text-[34px]' : 'text-[19px] md:text-[24px]'} /></dd>
    </div>
  );
  return (
    <section aria-label={t('الميزانية', 'Budget')} className="border-b border-line bg-surface">
      <div className="shell grid gap-x-12 gap-y-6 py-6 md:py-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="d-4 flex items-center gap-2">{t('ميزانية المكافآت', 'Rewards budget')}<Tag className="font-sans text-muted">{t('محاكاة', 'Simulated')}</Tag></h2>
            <p className="text-small text-muted">{t('الإجمالي', 'Total')} <Money v={DUHA.budget} className="text-[17px] text-ink" /></p>
          </div>
          <BudgetBar spent={DUHA.spent} reserved={DUHA.reserved} budget={DUHA.budget} className="!h-4" />
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-x-10">
            {part(t('مصروف', 'Spent'), DUHA.spent, 'bg-blue-600', true)}
            {part(t('محجوز للمراجعة', 'Held for review'), DUHA.reserved, 'bg-blue-300')}
            {part(t('متبقٍ', 'Left'), left, 'bg-line ring-1 ring-inset ring-muted/30')}
          </dl>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 lg:border-s lg:border-t-0 lg:ps-12 lg:pt-0">
          <Fact label={t('تكلفة الألف الفعلية', 'Actual cost per 1,000')} note={cpm === DUHA.rate ? <span className="inline-flex items-center gap-1 font-semibold text-ok-fg"><Icon name="check" size={14} />{t('مطابقة للسعر المتفق عليه', 'Matches the agreed rate')}</span> : null}><Money v={cpm} className="text-[24px] md:text-[34px]" /></Fact>
          <Fact label={t('السعر المتفق عليه', 'Agreed rate')} note={t('لكل 1,000 مشاهدة معتمدة', 'per 1,000 approved views')}><Money v={DUHA.rate} className="text-[24px] text-muted md:text-[34px]" /></Fact>
          <Fact className="desk:hidden" label={t('المقاطع المقبولة', 'Accepted clips')}><Count v={DUHA.accepted} className="text-[19px]" /> <span className="text-small text-muted">{t('من', 'of')} <Count v={DUHA.submitted} className="text-[15px]" /></span></Fact>
          <Fact className="desk:hidden" label={t('تنتهي في', 'Ends on')} note={t(`بقي ${daysAr(daysLeft)}`, `${daysLeft} days left`)}><span className="text-small font-semibold">{formatDay(DUHA.endsAt, lang, true)}</span></Fact>
          <Fact className="col-span-2 desk:hidden" label={t('المنصات', 'Platforms')}><span className="flex flex-wrap gap-x-4 text-small font-medium">{DUHA.platforms.map((n) => <PlatformTag key={n} name={n} />)}</span></Fact>
        </dl>
      </div>
    </section>
  );
}

/* ── Views per day. The list beside the chart is its legend and its filter. ─ */
function Performance({ platform, setPlatform }: { platform: Platform | null; setPlatform: (p: Platform | null) => void }) {
  const { t, p, lang, motion } = useApp();
  const root = useRef<HTMLDivElement>(null);
  const phone = useBelow(48);
  const picked = platform ? [platform] : ORDER;
  const series = picked.map((k) => ({ key: k, label: p(PLATFORM[k]), color: SERIES[ORDER.indexOf(k)]!, values: duhaDaily.map((d) => d[k]) }));
  const perDay = duhaDaily.map((d) => picked.reduce((s, k) => s + d[k], 0));
  const sum = perDay.reduce((a, b) => a + b, 0);
  const best = perDay.indexOf(Math.max(...perDay));
  const started = useRef(false);
  useGSAP(() => {
    if (!started.current) { started.current = true; return; }
    if (motion === 'full') gsap.fromTo('[data-follow] > *', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.28, stagger: 0.04, ease: 'power2.out' });
  }, { scope: root, dependencies: [platform, motion] });
  return (
    <div ref={root}>
      <Panel title={t('المشاهدات المعتمدة يوماً بيوم', 'Approved views day by day')} pad={false}>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_312px]">
          <div className="order-2 min-w-0 p-4 pt-3 md:p-5 md:pt-3 lg:order-1">
            <TimeColumns key={platform ?? 'all'} days={duhaDaily.map((d) => formatDay(d.day, lang))} series={series} height={phone ? 216 : 286} unit={platform ? t(`${PLATFORM[platform].ar}، مشاهدات معتمدة`, `${PLATFORM[platform].en}, approved views`) : t('مشاهدات معتمدة', 'Approved views')} caption={t('المشاهدات المعتمدة في كل يوم بحسب المنصة', 'Approved views on each day, by platform')} />
          </div>
          <div className="order-1 border-line-soft p-4 pt-1 md:p-5 md:pt-1 lg:order-2 lg:border-s">
            <div data-follow aria-live="polite">
              <p className="text-micro text-muted">{platform ? p(PLATFORM[platform]) : t('كل المنصات', 'All platforms')}</p>
              <p><Count v={sum} className="text-[40px] md:text-[46px]" /></p>
              <p className="text-small text-muted">{t('أعلى يوم', 'Best day')}: {formatDay(duhaDaily[best]!.day, lang)}{t('،', ',')} <Count v={perDay[best]!} className="text-[15px] text-ink" /></p>
              <p className="text-micro text-muted">{t(`من قراءات المنصات والإدخال بإثبات، آخرها ${formatStamp(LAST_READ, 'ar')}`, `From platform readings and entries with proof, latest ${formatStamp(LAST_READ, 'en')}`)}</p>
            </div>
            <div className="mt-4 mb-1 flex min-h-8 items-center justify-between"><h3 className="text-small font-semibold">{t('بحسب المنصة', 'By platform')}</h3>{platform && <button type="button" onClick={() => setPlatform(null)} className="min-h-8 rounded-chip px-2 text-micro font-semibold text-blue-700 hover:bg-blue-100">{t('اعرض الكل', 'Show all')}</button>}</div>
            <div className="-mx-2.5"><BarList active={platform} onPick={(k) => setPlatform(k === platform ? null : (k as Platform))}
              rows={ORDER.map((k, i) => ({ key: k, value: TOTAL[k], color: SERIES[i]!, label: <span className="inline-flex items-center gap-2"><PlatformIcon name={k} size={15} />{p(PLATFORM[k])}<span className="fig text-micro text-muted">{Math.round((TOTAL[k] / DUHA.views) * 100)}%</span></span> }))} /></div>
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* ── What clippers were asked for ────────────────────────────────────────── */
function Brief() {
  const { t, p, lang } = useApp();
  return (
    <section aria-labelledby="brief-h" className="min-w-0">
      <header className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1"><h2 id="brief-h" className="d-2">{t('التعليمات', 'Instructions')}</h2><Badge tone="info">{t('النسخة 2، السارية الآن', 'Version 2, in force now')}</Badge></header>
      <p className="max-w-[62ch] text-[17px] leading-[1.75]">{p(DUHA.brief)}</p>
      <p className="mt-2 text-small text-muted">{t('طول المقطع', 'Clip length')}: <span className="font-semibold text-ink">{p(DUHA.clipLength)}</span></p>
      <div className="mt-6 mb-6 grid gap-x-8 gap-y-6 md:grid-cols-2"><Rules kind="must" items={DUHA.must} /><Rules kind="never" items={DUHA.never} /></div>
      <Expand title={t('ما الذي تغيّر في النسخة 2', 'What changed in version 2')} meta={formatDay('2026-12-06', lang)}>
        <p>{t('أُضيف شرط إظهار عبارة «إعلان» بوضوح. وافق عليه كل كليبر من جديد قبل أن يسلّم مقطعاً بعدها.', 'Showing the word “إعلان” (ad) clearly became a requirement. Every clipper accepted the new version before submitting again.')}</p>
      </Expand>
      <Expand title={t('كيف تُحتسب المكافأة', 'How a reward is counted')} className="border-b">
        <p>{t('المشاهدات المعتمدة ÷ 1,000 × 5.00 ر.س، ولا يتجاوز المقطع الواحد 1,500.00 ر.س. المقطع الذي لم يبلغ 5,000 مشاهدة معتمدة لا يُصرف عليه شيء.', 'Approved views ÷ 1,000 × 5.00 SAR, up to 1,500.00 SAR for one clip. A clip below 5,000 approved views costs nothing.')}</p>
      </Expand>
    </section>
  );
}

/* ── History, and the one thing a client can ask for here ────────────────── */
interface Step { day: string; what: Pair; who: Pair }
const AGENCY: Pair = { ar: 'الوكالة', en: 'Agency' }, CLIENT: Pair = { ar: 'العميل', en: 'Client' };
const steps: Step[] = [
  { day: '2026-12-24', what: { ar: 'سُلّم مقطع وبدأت مراجعته', en: 'A clip was submitted and its review began' }, who: { ar: 'كليبر', en: 'Clipper' } },
  { day: '2026-12-20', what: { ar: 'رُفض مقطع بسبب مكتوب', en: 'A clip was rejected with a written reason' }, who: AGENCY },
  { day: '2026-12-11', what: { ar: 'سجّلتم رأيكم في مقطع', en: 'You recorded an opinion on a clip' }, who: CLIENT },
  { day: '2026-12-06', what: { ar: 'نُشرت النسخة 2 من التعليمات', en: 'Version 2 of the instructions was published' }, who: AGENCY },
  { day: '2026-11-22', what: { ar: 'بدأت الحملة', en: 'The campaign started' }, who: AGENCY },
  { day: '2026-11-20', what: { ar: 'أُكّد تمويل الحملة (محاكاة)', en: 'The campaign’s funding was confirmed (simulated)' }, who: AGENCY },
  { day: '2026-11-18', what: { ar: 'نُشرت النسخة 1 من التعليمات', en: 'Version 1 of the instructions was published' }, who: AGENCY },
  { day: '2026-11-16', what: { ar: 'حُدّدت الشروط التجارية', en: 'The commercial terms were set' }, who: AGENCY },
  { day: '2026-11-12', what: { ar: 'أُنشئت مسودة الحملة', en: 'The campaign draft was created' }, who: CLIENT },
];
function History({ pause, askPause }: { pause: PauseRequest | null; askPause: () => void }) {
  const { t, p, lang } = useApp();
  const [all, setAll] = useState(false);
  const list: Step[] = pause ? [{ day: '2026-12-24', what: { ar: 'طُلب إيقاف الحملة مؤقتاً', en: 'A pause of the campaign was requested' }, who: CLIENT }, ...steps] : steps;
  const shown = all ? list : list.slice(0, 5);
  const row = (x: Step, i: number): ReactNode => (
    <li key={x.day + x.what.en} className={cx('grid grid-cols-[76px_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-line py-2.5 text-[15px]', pause && i === 0 && 'animate-fade')}>
      <time dateTime={x.day} className="text-small whitespace-nowrap text-muted">{formatDay(x.day, lang)}</time><span className="font-medium">{p(x.what)}</span><span className="text-micro text-muted">{p(x.who)}</span>
    </li>
  );
  return (
    <div className="grid min-w-0 content-start gap-10">
      <section aria-labelledby="history-h">
        <h2 id="history-h" className="d-2 mb-3">{t('سجل الحملة', 'Campaign history')}</h2>
        <ol className="border-t border-line">{shown.map(row)}</ol>
        {list.length > 5 && <Button v="ghost" s="sm" className="mt-2 -ms-3 min-h-11" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? t('اعرض الأحدث فقط', 'Show the latest only') : t(`اعرض السجل كاملاً (${list.length})`, `Show the whole history (${list.length})`)}</Button>}
      </section>
      <section id="pause" aria-labelledby="pause-h" className="border-s-2 border-line ps-5">
        <h2 id="pause-h" className="d-4">{pause ? t('طلب الإيقاف بانتظار رد الوكالة', 'Your request to pause is waiting for the agency') : t('إيقاف الحملة', 'Pausing the campaign')}</h2>
        {pause ? (
          <div className="animate-fade"><p className="mt-1 text-small text-muted">{t('تبقى الحملة نشطة حتى تردّ الوكالة على طلبك.', 'The campaign stays active until the agency answers.')}</p><blockquote className="mt-2 text-[15px]">«{pause.note}»</blockquote></div>
        ) : (
          <><p className="mt-1 max-w-[46ch] text-small text-muted">{t('لا تتوقف الحملة فوراً: يصل طلبك إلى الوكالة وتردّ عليه.', 'The campaign does not stop at once: your request reaches the agency, which answers it.')}</p><Button v="secondary" className="mt-3" onClick={askPause}>{t('اطلب إيقاف الحملة', 'Request a pause')}</Button></>
        )}
      </section>
    </div>
  );
}

export function PauseDialog({ open, onClose, onSend }: { open: boolean; onClose: () => void; onSend: (r: PauseRequest) => void }) {
  const { t } = useApp();
  const demo = useDemoAction();
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const short = note.trim().length < 10;
  const send = () => {
    if (short) { setTried(true); return; }
    onSend({ note: note.trim() });
    demo('وصل طلبك إلى الوكالة.', 'Your request reached the agency.');
  };
  return (
    <Dialog open={open} onClose={onClose} title={t('طلب إيقاف الحملة مؤقتاً', 'Request a pause of the campaign')}
      footer={<><Button v="secondary" onClick={onClose}>{t('تراجع', 'Go back')}</Button><Button onClick={send}>{t('أرسل الطلب', 'Send the request')}</Button></>}>
      <div className="grid gap-4">
        <p className="text-[15px]">{t('تبقى الحملة نشطة حتى تردّ الوكالة. إن أُوقفت توقّف تسليم مقاطع جديدة، وتستمر مراجعة ما سُلّم واحتسابه.', 'The campaign stays active until the agency answers. If it is paused, no new clips can be submitted, and clips already submitted are still reviewed and counted.')}</p>
        <Field label={t('سبب الطلب', 'Reason for the request')} hint={t('تقرؤه الوكالة.', 'The agency reads it.')} {...(tried && short ? { error: t(`اكتب السبب في ${arCount(10, '', '', 'أحرف', 'حرفاً', 'حرف')} على الأقل.`, 'Write the reason in at least 10 characters.') } : {})}>
          {(ids) => <Textarea {...ids} data-autofocus rows={4} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
      </div>
    </Dialog>
  );
}
