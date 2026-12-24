import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useApp } from '@/app/state';
import { campaign, formatDay, PLATFORM, type Campaign, type Pair } from '@/data/demo';
import { formatAmount, formatCount } from '@/data/rules';
import { Spark, useCompact } from '@/ui/charts';
import { Icon } from '@/ui/icons';
import { Badge, Button, buttonClass, Count, cx, DemoTag, Dialog, Empty, Field, Money, PlatformTag, SourceTag, Tag, Textarea, useDemoAction, type Tone } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag } from '@/video/player';
import { clippers, heldFor, reviewClips, TARGET, type ReviewClip } from './nav';
import { logAudit, ME } from './System';
import { Age, CLIPS, counted, Handle, Kbd, KeyHelp, takeAim, Thumb, useAdmin, useHotkeys, useMedia } from './shared';

type Verdict = 'accept' | 'edit' | 'reject';
interface Reason { code: string; text: Pair; phrases: Pair[] }
const p2 = (ar: string, en: string): Pair => ({ ar, en });
const REASONS: Record<'edit' | 'reject', Reason[]> = {
  edit: [
    { code: 'F1', text: p2('الوصف أو الوسم ناقص', 'Caption or tag missing'), phrases: [p2('أضف وسم الحملة في الوصف.', 'Add the campaign tag to the caption.'), p2('اذكر اسم الجهة المعلنة في أول سطر من الوصف.', 'Name the advertiser in the first line of the caption.')] },
    { code: 'F2', text: p2('إفصاح الإعلان ناقص', 'Ad disclosure missing'), phrases: [p2('أضف كلمة «إعلان» في أول المقطع.', 'Add the word “إعلان” (ad) at the start of the clip.'), p2('كبّر كلمة «إعلان» لتُقرأ على الجوال.', 'Make the word “إعلان” (ad) large enough to read on a phone.')] },
    { code: 'F3', text: p2('إثبات الجمهور غير واضح', 'Audience proof is unclear'), phrases: [p2('أرسل صورة كاملة لصفحة الجمهور يظهر فيها التاريخ.', 'Send a full screenshot of the audience page with the date showing.'), p2('الصورة مقصوصة، ونسبة السعودية لا تظهر.', 'The screenshot is cropped and the share from Saudi Arabia is not visible.')] },
  ],
  reject: [
    { code: 'R1', text: p2('ليس من المصادر المعتمدة', 'Not from the approved sources'), phrases: [p2('المشاهد ليست من المواد المرفقة بالحملة.', 'The footage is not from the material supplied with the campaign.')] },
    { code: 'R2', text: p2('المعنى تغيّر أو العنوان مضلل', 'Meaning changed or misleading title'), phrases: [p2('القصّ حذف جزءاً يغيّر معنى الكلام.', 'The cut removes a part that changes the meaning.'), p2('العنوان لا يطابق ما يقال في المقطع.', 'The title does not match what is said in the clip.')] },
    { code: 'R3', text: p2('جودة دون الحد', 'Quality below the minimum'), phrases: [p2('الصوت غير واضح.', 'The sound is not clear.'), p2('الصورة مشوّشة على الجوال.', 'The picture is blurred on a phone.')] },
    { code: 'R4', text: p2('نسخة من مقطع كليبر آخر', 'Copy of another clipper’s clip'), phrases: [p2('سُلّم المقطع نفسه من كليبر آخر قبلك.', 'Another clipper submitted the same clip before you.')] },
    { code: 'R5', text: p2('نسبة الجمهور دون الشرط', 'Audience share below the condition'), phrases: [p2('نسبة الجمهور في السعودية أقل من شرط الحملة.', 'The share of viewers in Saudi Arabia is below the campaign’s condition.')] },
    { code: 'R7', text: p2('منشور من غير الحساب الموثَّق', 'Not published from the verified account'), phrases: [p2('الرابط من حساب غير الحساب الموثَّق لدينا.', 'The link is from an account other than the one we verified.')] },
  ],
};
const VERDICT: Record<Verdict, Pair & { tone: Tone }> = { accept: { ar: 'مقبول', en: 'Accepted', tone: 'ok' }, edit: { ar: 'بحاجة لتعديل', en: 'Needs an edit', tone: 'info' }, reject: { ar: 'مرفوض', en: 'Rejected', tone: 'no' } };
/** Keeps a handle in its own direction inside an announced sentence. */
const iso = (s: string) => `\u2066${s}\u2069`;

export function Review() {
  const { t, p, lang, motion } = useApp();
  const act = useDemoAction();
  const { isDone, finish, record } = useAdmin();
  const list = reviewClips.filter((x) => !isDone(x.id));
  const [id, setId] = useState(() => takeAim() ?? list[0]?.id ?? '');
  const [decided, setDecided] = useState<{ id: string; v: Verdict }[]>([]);
  const [ticks, setTicks] = useState<Record<string, number[]>>({});
  const [asking, setAsking] = useState(false);
  const [form, setForm] = useState<'edit' | 'reject' | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const x = list.find((y) => y.id === id) ?? list[0];
  const at = x ? list.indexOf(x) : -1;

  const open = useCallback((next: string) => { setId(next); setAsking(false); }, []);
  const step = (d: number) => { const y = list[at + d]; if (y) open(y.id); };
  const decide = (v: Verdict, reason?: Reason, note?: string) => {
    if (!x) return;
    const next = list[at + 1] ?? list[at - 1];
    const left = list.length - 1;
    finish(x.id);
    setDecided((d) => [{ id: x.id, v }, ...d]);
    setForm(null);
    open(next?.id ?? '');
    const rest = left ? t(`، وبقي ${counted(left, CLIPS, 'ar')}`, `, ${counted(left, CLIPS, 'en')} left`) : t('، وانتهت القائمة', ', and the queue is clear');
    const said = { accept: ['قُبل مقطع', 'Accepted the clip by'], edit: ['طُلب تعديل مقطع', 'Asked for an edit from'], reject: ['رُفض مقطع', 'Rejected the clip by'] }[v] as [string, string];
    act(`${said[0]} ${iso(x.handle)}${rest}.`, `${said[1]} ${x.handle}${rest}.`);
    record({ ar: `${{ accept: 'قبلتَ مقطع', edit: 'طلبتَ تعديل مقطع', reject: 'رفضتَ مقطع' }[v]} ${iso(x.handle)}`, en: `You ${{ accept: 'accepted a clip by', edit: 'asked for an edit from', reject: 'rejected a clip by' }[v]} ${x.handle}` }, x.media);
    const what = { accept: ['قُبل المقطع', 'Clip accepted'], edit: ['طُلب تعديل المقطع', 'Clip sent back for an edit'], reject: ['رُفض المقطع', 'Clip rejected'] }[v] as [string, string];
    logAudit({ who: ME, kind: 'clip', what: { ar: what[0], en: what[1] }, target: { ar: `${x.title.ar} · ${x.handle}`, en: `${x.title.en} · ${x.handle}` }, media: x.media, before: { ar: 'قيد المراجعة', en: 'Under review' }, after: VERDICT[v], ...(reason ? { reason: `${reason.code} · ${note}` } : {}) });
    requestAnimationFrame(() => head.current?.focus({ preventScroll: true }));
  };
  useHotkeys({
    KeyA: () => x && setAsking(true),
    KeyE: () => x && setForm('edit'),
    KeyR: () => x && setForm('reject'),
    KeyJ: () => step(1), ArrowDown: (e) => { e.preventDefault(); step(1); },
    KeyK: () => step(-1), ArrowUp: (e) => { e.preventDefault(); step(-1); },
    Space: (e) => { e.preventDefault(); stage.current?.querySelector<HTMLButtonElement>('[data-player] button')?.click(); },
    Escape: () => setAsking(false),
  });
  const late = list.filter((y) => y.hours > TARGET.review).length;

  return (
    <div className="lg:-mb-13" style={{ '--h': 'clamp(540px, calc(100svh - var(--bar) - 104px), 860px)' } as React.CSSProperties}>
      <header className="mb-3 flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 lg:mb-4">
        <h1 className="d-2 max-md:sr-only">{t('مراجعة المقاطع', 'Clip review')}</h1>
        {list.length > 0 && <p className="text-small font-semibold md:hidden"><span className="fig text-[17px]">{list.length}</span> {t('بانتظار القرار', 'awaiting a decision')}</p>}
        <DemoTag className="text-muted" />
        {late > 0 && <p className="text-small text-no-fg max-md:ms-auto">{lang === 'ar' ? (late === 1 ? 'مقطع واحد متأخر' : late === 2 ? 'مقطعان متأخران' : `${counted(late, CLIPS, 'ar')} متأخرة`) : `${late} late`}</p>}
        <KeyHelp className="ms-auto" keys={[{ k: ['A'], label: t('اقبل', 'Accept') }, { k: ['E'], label: t('اطلب تعديلاً', 'Request edit') }, { k: ['R'], label: t('ارفض', 'Reject') }, { k: ['J', 'K'], label: t('التالي، السابق', 'Next, previous') }, { k: ['Space'], label: t('شغّل أو أوقف', 'Play or pause') }]} />
      </header>
      {x ? (
        <div className="max-md:-mx-4 md:max-xl:grid md:max-xl:grid-cols-[300px_minmax(0,1fr)] md:max-xl:gap-x-5 max-lg:pb-16 lg:max-xl:grid-cols-[330px_minmax(0,1fr)] xl:grid xl:h-(--h) xl:grid-cols-[212px_minmax(0,1fr)_384px] xl:overflow-hidden xl:rounded-card xl:bg-surface xl:ring-1 xl:ring-line wide:grid-cols-[264px_auto_minmax(0,1fr)]">
          <QueueList list={list} current={x.id} onPick={open} decided={decided} />
          <div ref={stage} className="relative grid place-items-center bg-ink md:max-xl:self-start md:max-xl:overflow-hidden md:max-xl:rounded-card">
            <div data-player key={x.id} className={cx('h-[min(54svh,540px)] md:h-auto md:w-full wide:h-(--h) wide:w-auto', 'aspect-[9/16] xl:max-h-(--h)', motion === 'full' && 'animate-fade')}>
              <ClipPlayer media={x.media} label={p(x.title)} active eager rounded="rounded-none" className="size-full"><PlaceholderTag className="absolute start-3 top-5" /></ClipPlayer>
            </div>
            <StageStep d={-1} off={at <= 0} onClick={() => step(-1)} />
            <StageStep d={1} off={at >= list.length - 1} onClick={() => step(1)} />
          </div>
          <Decision key={`${x.id}-d`} x={x} head={head} at={at} total={list.length} ticks={ticks[x.id] ?? []} onTick={(i) => setTicks((s) => { const v = s[x.id] ?? []; return { ...s, [x.id]: v.includes(i) ? v.filter((k) => k !== i) : [...v, i] }; })}
            asking={asking} setAsking={setAsking} onAccept={() => decide('accept')} onForm={setForm} />
        </div>
      ) : (
        <div className="rounded-card bg-surface ring-1 ring-line">
          <Empty icon="check" title={t('قائمة المراجعة فارغة', 'The queue is clear')} body={t('لا مقطع ينتظر قراراً الآن. ما يسلّمه الكليبرز يظهر هنا.', 'No clip awaits a decision now. New submissions appear here.')} action={<BackToWork />} />
          <Decided items={decided} className="border-t border-line-soft p-4" />
        </div>
      )}
      {x && form && <ReasonDialog key={`${x.id}-${form}`} kind={form} x={x} onClose={() => setForm(null)} onSend={(r, note) => decide(form, r, note)} />}
    </div>
  );
}
function BackToWork() {
  const { t, href } = useApp();
  return <a href={href('admin')} className={buttonClass('primary')}>{t('عد إلى العمل الآن', 'Back to Work now')}</a>;
}
function StageStep({ d, off, onClick }: { d: 1 | -1; off: boolean; onClick: () => void }) {
  const { t } = useApp();
  return (
    <button type="button" onClick={onClick} disabled={off} aria-label={d > 0 ? t('المقطع التالي', 'Next clip') : t('المقطع السابق', 'Previous clip')}
      className={cx('on-dark absolute inset-y-0 my-auto grid h-20 w-11 place-items-center text-surface disabled:opacity-25 md:hidden', d > 0 ? 'end-0' : 'start-0')}>
      <Icon name="chevron" size={24} className={d < 0 ? '[transform:none] ltr:[transform:scaleX(-1)]' : ''} />
    </button>
  );
}

/* ── Queue ───────────────────────────────────────────────────────────────── */
/** Rows slide into the place of the one that left. */
function useSlide(ref: RefObject<HTMLElement | null>, key: string, on: boolean) {
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const rows = [...(ref.current?.querySelectorAll<HTMLElement>('[data-id]') ?? [])];
    const now = new Map(rows.map((r) => [r.dataset.id!, r.offsetTop]));
    if (on) for (const r of rows) {
      const d = (tops.current.get(r.dataset.id!) ?? r.offsetTop) - r.offsetTop;
      if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(0.2,0.7,0.2,1)' });
    }
    tops.current = now;
  }, [ref, key, on]);
}
function QueueList({ list, current, onPick, decided }: { list: ReviewClip[]; current: string; onPick: (id: string) => void; decided: { id: string; v: Verdict }[] }) {
  const { t, p, motion } = useApp();
  const compact = useCompact();
  const strip = useMedia('(max-width: 79.99rem)');
  const box = useRef<HTMLOListElement>(null);
  useSlide(box, list.map((x) => x.id).join(), motion === 'full' && !strip);
  useEffect(() => { box.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [current]);
  const name = t('مقاطع تنتظر القرار، الأقدم أولاً', 'Clips awaiting a decision, oldest first');
  if (strip) return (
    <ol ref={box} aria-label={name} className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-3 md:col-span-2 md:px-0">
      {list.map((x) => {
        const on = x.id === current; const late = x.hours > TARGET.review;
        return <li key={x.id}><button type="button" aria-current={on ? 'true' : undefined} onClick={() => onPick(x.id)} aria-label={`${p(x.title)}، ${x.handle}${late ? t('، متأخر', ', late') : ''}`} className={cx('relative block rounded-[9px] p-[3px] ring-2 ring-inset transition-shadow', on ? 'ring-blue-600' : 'ring-transparent')}><Thumb media={x.media} className={cx('h-15 w-10.5 transition-opacity', !on && 'opacity-75')} />{late && <span aria-hidden="true" className="absolute inset-x-[3px] bottom-[3px] h-1 rounded-b-[6px] bg-no-fg" />}</button></li>;
      })}
    </ol>
  );
  return (
    <div className="flex min-h-0 flex-col border-e border-line">
      <p className="flex items-baseline justify-between gap-2 border-b border-line-soft px-4 py-2.5 text-small"><span className="font-semibold"><span className="fig text-[15px]">{list.length}</span> {t('بانتظار القرار', 'awaiting a decision')}</span><span className="text-micro text-muted">{t('الأقدم أولاً', 'Oldest first')}</span></p>
      <ol ref={box} aria-label={name} className="relative min-h-0 flex-1 overflow-y-auto p-1.5">
        {list.map((x) => {
          const on = x.id === current;
          return (
            <li key={x.id} data-id={x.id}>
              <button type="button" aria-current={on ? 'true' : undefined} onClick={() => onPick(x.id)} className={cx('flex w-full items-center gap-3 rounded-[10px] p-1.5 text-start transition-colors duration-150', on ? 'bg-blue-100' : 'hover:bg-line-soft')}>
                <Thumb media={x.media} className="h-16 w-9" />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="flex items-center justify-between gap-2"><Handle className="truncate text-small font-semibold">{x.handle}</Handle><span className="text-muted"><PlatformTag name={x.platform} withName={false} /></span></span>
                  <span className="truncate text-micro text-muted">{p(campaign(x.campaign).name)}</span>
                  <span className="flex items-center justify-between gap-2"><Age hours={x.hours} target={TARGET.review} bar={false} className="[&_.fig]:!text-[13px] [&_span]:!text-micro" /><span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-micro text-muted"><Icon name="eye" size={13} className="max-wide:hidden" />{compact(x.reading)}<span className="sr-only">{t('مشاهدة', 'views')}</span></span></span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <Decided items={decided} className="border-t border-line-soft px-4 py-3" />
    </div>
  );
}
function Decided({ items, className }: { items: { id: string; v: Verdict }[]; className?: string }) {
  const { t, p } = useApp();
  if (!items.length) return null;
  return (
    <div className={className}>
      <p className="mb-1.5 text-micro font-semibold text-muted">{t('قرّرت فيها الآن', 'Decided just now')}</p>
      <ul className="grid gap-1.5">
        {items.slice(0, 3).map((d) => { const x = reviewClips.find((y) => y.id === d.id)!; return <li key={d.id} className="flex items-center gap-2.5 text-micro"><Thumb media={x.media} className="h-8 w-5 !rounded-[4px]" /><Handle className="min-w-0 flex-1 truncate">{x.handle}</Handle><Badge tone={VERDICT[d.v].tone}>{p(VERDICT[d.v])}</Badge></li>; })}
      </ul>
    </div>
  );
}

/* ── Facts and decision ──────────────────────────────────────────────────── */
function readingCurve(x: ReviewClip): number[] { const k = 4 + (x.id.charCodeAt(2) % 4); return Array.from({ length: 8 }, (_, i) => Math.round((x.reading * (1 - Math.exp((-k * i) / 9))) / (1 - Math.exp((-k * 7) / 9)))); }
function Decision({ x, head, at, total, ticks, onTick, asking, setAsking, onAccept, onForm }: {
  x: ReviewClip; head: RefObject<HTMLHeadingElement | null>; at: number; total: number; ticks: number[]; onTick: (i: number) => void;
  asking: boolean; setAsking: (v: boolean) => void; onAccept: () => void; onForm: (k: 'edit' | 'reject') => void;
}) {
  const { t, p, lang, href } = useApp();
  const c = campaign(x.campaign);
  const reward = heldFor(x);
  const rules = checklist(c);
  const left = rules.length - ticks.length;
  const past = clippers.find((y) => y.handle === x.handle);
  return (
    <div className="flex min-w-0 flex-col bg-surface md:max-xl:overflow-hidden md:max-xl:rounded-card md:max-xl:ring-1 md:max-xl:ring-line lg:h-[calc(var(--h)-78px)] xl:h-(--h)">
      <div className="min-h-0 flex-1 px-4 py-4 md:px-5 lg:overflow-y-auto" tabIndex={-1}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 ref={head} tabIndex={-1} className="d-3 truncate outline-none">{p(x.title)}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-small text-muted"><Handle className="font-semibold text-ink">{x.handle}</Handle><PlatformTag name={x.platform} /></p>
          </div>
          <div className="shrink-0 text-end"><p className="mb-1.5 text-micro text-muted"><span className="fig">{at + 1} / {total}</span></p><Age hours={x.hours} target={TARGET.review} bar={false} /></div>
        </div>

        <dl className="mt-4 grid grid-cols-2 border-y border-line-soft py-3">
          <div className="min-w-0 pe-3">
            <dt className="text-micro text-muted">{t('آخر قراءة، لم تُعتمد', 'Latest reading, not approved')}</dt>
            <dd className="mt-1.5"><span className="flex items-center justify-between gap-2"><Count v={x.reading} className="text-[26px]" /><Spark values={readingCurve(x)} width={64} height={24} className="text-blue-600 max-wide:hidden" /></span><SourceTag source={x.source} className="mt-1.5" /></dd>
          </div>
          <div className="min-w-0 border-s border-line-soft ps-4">
            <dt className="flex items-center gap-1.5 text-micro text-muted">{t('محجوز له، تقدير', 'Held, an estimate')}<Tag>{t('محاكاة', 'Simulated')}</Tag></dt>
            <dd className="mt-1.5"><Money v={reward.total} className="text-[26px]" />
              <span className="mt-1.5 block text-micro text-muted">{reward.belowMin
                ? <>{t('دون الحد الأدنى', 'Below the minimum of')} <Count v={c.minViews} /> {t('مشاهدة', 'views')}</>
                : <span className="fig font-sans !font-medium">{formatCount(x.reading)} ÷ 1,000 × {formatAmount(c.rate)}{c.model === 'hybrid' ? ` + ${formatAmount(c.fixed)}` : ''}</span>}</span>
            </dd>
          </div>
        </dl>

        {x.rounds.map((r) => (
          <div key={r.at} className="mt-4 rounded-control bg-info-bg px-3.5 py-3 text-small">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold text-info-fg"><span>{t('أُعيد تسليمه بعد طلب تعديل', 'Resubmitted after an edit request')}</span><span className="text-micro font-medium">{formatDay(r.at, lang)}</span></p>
            <p className="mt-1 flex justify-between gap-3"><span>{p(r.text)}</span><span className="fig text-[13px] text-muted">{r.code}</span></p>
            <p className="text-muted">{p(r.note)}</p>
          </div>
        ))}

        <fieldset className="mt-4">
          <legend className="float-start text-small font-semibold">{t('تعليمات الحملة', 'Campaign instructions')}</legend>
          <p className="flex items-baseline justify-end gap-3 text-micro text-muted"><span className="fig text-[13px]">{ticks.length} / {rules.length}</span></p>
          <ul className="clear-both mt-1.5">
            {rules.map((r, i) => {
              const on = ticks.includes(i);
              return (
                <li key={i} className="border-t border-line-soft first:border-t-0">
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1 text-small lg:min-h-9">
                    <input type="checkbox" checked={on} onChange={() => onTick(i)} className="size-[18px] shrink-0 accent-blue-600" />
                    <span className={cx('min-w-0 flex-1 transition-colors', on && 'text-muted')}>{p(r.text)}</span>
                    {r.never && <span className="inline-flex shrink-0 items-center gap-1 text-micro font-semibold text-no-fg"><Icon name="x" size={12} strokeWidth={2.5} />{t('ممنوع', 'Not allowed')}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <dl className="mt-3 divide-y divide-line-soft border-t border-line text-small">
          <Line label={t('الحملة', 'Campaign')}><a href={href('campaign')} className="font-medium text-blue-700 hover:underline">{p(c.name)}</a></Line>
          <Line label={t('الحساب', 'Account')}><span className="inline-flex items-center gap-1.5 text-ok-fg"><Icon name="shield" size={15} />{t(`موثَّق منذ ${formatDay(x.verified, 'ar')}`, `Verified since ${formatDay(x.verified, 'en')}`)}</span></Line>
          {past && <Line label={t('مقاطعه السابقة', 'Earlier clips')}>{t('قُبل', 'Accepted')} <Count v={past.accepted} />{past.rejected > 0 && <>{t('، ورُفض', ', rejected')} <Count v={past.rejected} /></>}</Line>}
          <Line label={t('نُشر في', 'Posted on')}>{formatDay(x.postedAt, lang)}، {p(PLATFORM[x.platform].format)}</Line>
          <Line label={t('رأي العميل', 'The client’s opinion')}>
            {x.opinion ? <span className="grid justify-items-end"><span className="inline-flex items-center gap-1.5"><Icon name={x.opinion.v === 'like' ? 'thumbUp' : 'thumbDown'} size={15} />{x.opinion.v === 'like' ? t('أعجبه', 'Likes it') : t('لم يعجبه', 'Does not like it')}</span></span> : <span className="text-muted">{t('لم يكتب رأياً', 'None recorded')}</span>}
          </Line>
        </dl>
        {x.opinion && <p className="border-t border-line-soft py-2 text-micro text-muted">{x.opinion.note && <span className="mb-0.5 block text-small text-ink">{t(`«${x.opinion.note.ar}»`, `“${x.opinion.note.en}”`)}</span>}{t('رأي يُسجَّل ولا يقرر. القرار للوكالة.', 'Recorded, not binding. The agency decides.')}</p>}
      </div>

      <div className="border-line bg-surface px-4 py-2.5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(60px+env(safe-area-inset-bottom))] max-lg:z-40 max-lg:border-t md:px-5 lg:border-t lg:py-3.5">
        {asking ? (
          <div className="grid animate-fade gap-2.5" role="group" aria-label={t('تأكيد القبول', 'Confirm acceptance')}>
            <p className="text-small"><span className="font-semibold">{t('تقبل المقطع؟ لا رجوع عن القبول من هنا.', 'Accept the clip? This cannot be undone here.')}</span>{left > 0 && <span className="text-wait-fg"> {t(`لم تؤشّر على ${counted(left, RULES, 'ar')} بعد.`, `${counted(left, RULES, 'en')} not ticked yet.`)}</span>}</p>
            <div className="flex gap-2"><AcceptButton onClick={onAccept}>{t('نعم، اقبله', 'Yes, accept it')}</AcceptButton><Button v="secondary" onClick={() => setAsking(false)}>{t('تراجع', 'Back')}</Button></div>
          </div>
        ) : (
          <div className="flex gap-2 wide:gap-1.5 md:max-lg:justify-end">
            <Button v="ok" icon="check" className="flex-1 !px-3 md:max-lg:max-w-80" onClick={() => setAsking(true)}>{t('اقبل', 'Accept')}<Key>A</Key></Button>
            <Button v="secondary" onClick={() => onForm('edit')} className="!px-3.5">{t('اطلب تعديلاً', 'Request edit')}<Key>E</Key></Button>
            <Button v="danger" onClick={() => onForm('reject')} className="!px-3.5">{t('ارفض', 'Reject')}<Key>R</Key></Button>
          </div>
        )}
      </div>
    </div>
  );
}
const RULES = { one: 'تعليمة واحدة', two: 'تعليمتين', few: 'تعليمات', many: 'تعليمة', en: ['instruction', 'instructions'] as [string, string] };
function checklist(c: Campaign): { text: Pair; never?: boolean }[] {
  return [...c.must.map((text) => ({ text })), { text: { ar: `الطول ${c.clipLength.ar}`, en: `Length: ${c.clipLength.en}` } }, ...c.never.map((text) => ({ text, never: true }))];
}
const Key = ({ children }: { children: string }) => <Kbd className="opacity-75 max-wide:hidden">{children}</Kbd>;
/** Takes the focus when the question opens, so Enter answers it. */
function AcceptButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => { box.current?.querySelector('button')?.focus({ preventScroll: true }); }, []);
  return <span ref={box} className="flex flex-1"><Button v="ok" icon="check" className="flex-1" onClick={onClick}>{children}</Button></span>;
}
function Line({ label, children }: { label: string; children: ReactNode }) { return <div className="flex min-h-9 items-center justify-between gap-4 py-1"><dt className="shrink-0 text-muted">{label}</dt><dd className="min-w-0 text-end">{children}</dd></div>; }

/* ── Reason window ───────────────────────────────────────────────────────── */
function ReasonDialog({ kind, x, onClose, onSend }: { kind: 'edit' | 'reject'; x: ReviewClip; onClose: () => void; onSend: (r: Reason, note: string) => void }) {
  const { t, p } = useApp();
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const reason = REASONS[kind].find((r) => r.code === code);
  const send = () => { setTried(true); if (reason && note.trim().length >= 3) onSend(reason, note.trim()); };
  const add = (s: string) => setNote((v) => (v.includes(s) ? v : `${v.trim()}${v.trim() ? ' ' : ''}${s}`));
  return (
    <Dialog open onClose={onClose} title={kind === 'edit' ? t('ما الذي يلزم تعديله؟', 'What needs to change?') : t('لماذا ترفض المقطع؟', 'Why reject the clip?')}
      footer={<><Button v="secondary" onClick={onClose}>{t('إلغاء', 'Cancel')}</Button><Button v={kind === 'edit' ? 'primary' : 'danger'} onClick={send}>{kind === 'edit' ? t('أرسل طلب التعديل', 'Send the edit request') : t('ارفض المقطع', 'Reject the clip')}</Button></>}>
      <div className="grid gap-5">
        <div className="flex items-center gap-3 text-small"><Thumb media={x.media} className="h-14 w-8" /><p className="min-w-0"><span className="block truncate font-semibold">{p(x.title)}</span><Handle className="text-muted">{x.handle}</Handle></p></div>
        <fieldset aria-describedby={tried && !reason ? 'reason-error' : undefined}>
          <legend className="mb-1 text-small font-semibold">{t('السبب', 'Reason')}</legend>
          <div className="-mx-2">
            {REASONS[kind].map((r, i) => (
              <label key={r.code} className={cx('flex min-h-11 cursor-pointer items-center gap-3 rounded-[8px] px-2 text-small transition-colors md:min-h-10', code === r.code ? 'bg-blue-100' : 'hover:bg-line-soft')}>
                <input type="radio" name="reason" data-autofocus={i === 0 ? '' : undefined} checked={code === r.code} onChange={() => setCode(r.code)} className="size-[18px] accent-blue-600" /><span className="flex-1">{p(r.text)}</span><span className="fig text-[13px] text-muted">{r.code}</span>
              </label>
            ))}
          </div>
          {tried && !reason && <p id="reason-error" className="mt-1 text-micro font-semibold text-no-fg">{t('اختر السبب.', 'Choose the reason.')}</p>}
        </fieldset>
        <div className="grid gap-2">
          <Field label={t('التوضيح', 'Explanation')} hint={t('يقرؤه الكليبر كما تكتبه، ولا يعرف من كتبه.', 'The clipper reads it as you write it, and does not see who wrote it.')} error={tried && note.trim().length < 3 ? t('اكتب توضيحاً يفهمه الكليبر.', 'Write an explanation the clipper can act on.') : undefined}>
            {(ids) => <Textarea {...ids} value={note} onChange={(e) => setNote(e.target.value)} rows={3} />}
          </Field>
          {reason && <div className="flex animate-fade flex-wrap gap-1.5" role="group" aria-label={t('عبارات جاهزة', 'Quick phrases')}>{reason.phrases.map((f) => <button key={f.en} type="button" onClick={() => add(p(f))} className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-start text-micro font-medium text-blue-700 ring-1 ring-inset ring-line hover:bg-blue-100"><Icon name="plus" size={13} />{p(f)}</button>)}</div>}
        </div>
        <p className="border-t border-line-soft pt-3 text-micro text-muted">{kind === 'edit' ? t('يعدّل الكليبر المقطع تحت الرابط نفسه خلال 72 ساعة، ثم يعود إلى المراجعة.', 'The clipper fixes the clip under the same link within 72 hours, and it comes back for review.') : t('لا يتغير الرفض بعد تسجيله، إلا باعتراض يُقبل. ولا يُسلَّم الرابط نفسه مرة أخرى.', 'A rejection stands once recorded, unless an appeal is accepted. The same link cannot be submitted again.')}</p>
      </div>
    </Dialog>
  );
}
