/** Small pieces shared by the clipper's screens. Anything general lives in src/ui. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, formatDay, readAt, type Campaign } from '@/data/demo';
import { formatAmount, formatCount } from '@/data/rules';
import { useSeen } from '@/ui/charts';
import { Icon } from '@/ui/icons';
import { Button, buttonClass, ClipStatusBadge, cx, Dialog, Money, Percent, PlatformTag, SourceTag, Textarea, useDemoAction, Field } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag } from '@/video/player';
import { ClipThumb, Poster } from '@/video/viewer';
import { addDays, APPEAL_DAYS, partsOf, qualifying, useClipper, type MyClip } from './store';

/* ── Words and numbers ───────────────────────────────────────────────────── */
/** Sets every figure inside a sentence in the figure face, always left to right. */
export function Txt({ children }: { children: string }) {
  return <>{children.split(/((?:[A-Z]+-)?\d(?:[\d,.:]*\d)?)/).map((s, i) => (i % 2 ? <span key={i} className="fig text-[1.07em]">{s}</span> : s))}</>;
}
type Forms = [one: string, two: string, few: string, many: string, other: string];
const arabic = new Intl.PluralRules('ar');
export function useNouns() {
  const { lang } = useApp();
  const say = (n: number, ar: Forms, en: [one: string, other: string]) => {
    const r = arabic.select(n);
    const form = lang === 'en' ? en[n === 1 ? 0 : 1] : ar[r === 'one' ? 0 : r === 'two' ? 1 : r === 'few' ? 2 : r === 'many' ? 3 : 4];
    return form.replace('#', formatCount(n));
  };
  return {
    clips: (n: number) => say(n, ['مقطع واحد', 'مقطعان', '# مقاطع', '# مقطعاً', '# مقطع'], ['# clip', '# clips']),
    hours: (n: number) => say(n, ['ساعة واحدة', 'ساعتان', '# ساعات', '# ساعة', '# ساعة'], ['# hour', '# hours']),
    views: (n: number) => say(n, ['مشاهدة واحدة', 'مشاهدتان', '# مشاهدات', '# مشاهدة', '# مشاهدة'], ['# view', '# views']),
    campaigns: (n: number) => say(n, ['حملة واحدة', 'حملتان', '# حملات', '# حملة', '# حملة'], ['# campaign', '# campaigns']),
    days: (n: number) => say(n, ['يوم واحد', 'يومان', '# أيام', '# يوماً', '# يوم'], ['# day', '# days']),
  };
}
/** A day and its month stay on one line. */
export function useDay() { const { lang } = useApp(); return (iso: string) => formatDay(iso, lang).replaceAll(' ', '\u00a0'); }

/** "80,000 ÷ 1,000 × 5.00 = 400.00", always written left to right. */
export function Formula({ views, terms, total, fixed = 0, className = '' }: { views: number; terms: Campaign; total: number; fixed?: number; className?: string }) {
  return <span dir="ltr" className={cx('fig whitespace-nowrap font-bold', className)}>{formatCount(views)} ÷ 1,000 × {formatAmount(terms.rate)}{fixed ? ` + ${formatAmount(fixed)}` : ''} = {formatAmount(total)}</span>;
}

/* ── Money ───────────────────────────────────────────────────────────────── */
export const MONEY_TONE = { available: 'bg-blue-600', held: 'bg-blue-300', reserved: 'bg-ink', paid: 'bg-muted/30' } as const;
/** The balance as one line: its parts always fill the total. It draws itself once. */
export function BalanceBar({ className = '' }: { className?: string }) {
  const { t, motion } = useApp();
  const { wallet: w } = useClipper();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const label = t(
    `متاح ${formatAmount(w.available)}، قيد الانتظار ${formatAmount(w.held)}، في طلب سحب ${formatAmount(w.reserved)}، مدفوع ${formatAmount(w.paid)}، من مجموع ${formatAmount(w.earned)} ر.س`,
    `Available ${formatAmount(w.available)}, on hold ${formatAmount(w.held)}, in a withdrawal ${formatAmount(w.reserved)}, paid ${formatAmount(w.paid)}, of ${formatAmount(w.earned)} SAR in total`);
  return (
    <div ref={ref} role="img" aria-label={label} className={cx('h-2 overflow-hidden rounded-full', className)}>
      <div className="flex h-full gap-[3px]" style={{ transformOrigin: 'var(--bar-origin)', transform: seen || motion === 'calm' ? 'none' : 'scaleX(0)', transition: motion === 'full' ? 'transform 620ms var(--ease-out-soft)' : 'none' }}>
        {(['available', 'held', 'reserved', 'paid'] as const).filter((k) => w[k] > 0).map((k) => <span key={k} className={cx('h-full', MONEY_TONE[k])} style={{ width: `${(w[k] / w.earned) * 100}%` }} />)}
      </div>
    </div>
  );
}

/* ── Campaign facts ──────────────────────────────────────────────────────── */
export function LeftBar({ pct, onDark = false, className = '' }: { pct: number; onDark?: boolean; className?: string }) {
  return <span aria-hidden="true" className={cx('block h-1 overflow-hidden rounded-full', onDark ? 'bg-surface/25' : 'bg-line', className)}><span className={cx('block h-full rounded-full', onDark ? 'bg-surface' : pct <= 15 ? 'bg-wait-fg' : 'bg-blue-600')} style={{ width: `${pct}%` }} /></span>;
}
export function Rate({ c, className = '', small = '' }: { c: Campaign; className?: string; small?: string }) {
  const { t } = useApp();
  return <span className="inline-flex flex-wrap items-baseline gap-x-1.5"><Money v={c.rate} className={className} /><span className={cx('text-micro', small)}>{t('لكل ألف مشاهدة', 'per 1,000 views')}</span></span>;
}
/** Which of the clipper's verified accounts can post for this campaign. */
export function Eligibility({ c }: { c: Campaign }) {
  const { t } = useApp();
  const list = qualifying(c);
  if (!list.length) return <p className="flex items-center gap-2 text-small text-no-fg"><Icon name="alert" size={17} />{t('ليس لك حساب موثَّق على منصات هذه الحملة.', 'You have no verified account on this campaign’s platforms.')}</p>;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-small">
      <span className="inline-flex items-center gap-1.5 font-semibold text-ok-fg"><Icon name="check" size={16} />{t('تشارك من', 'Post from')}</span>
      {list.map((a) => <span key={a.id} className="inline-flex items-center gap-1.5 text-muted"><PlatformTag name={a.platform} withName={false} /><span dir="ltr">{a.handle}</span></span>)}
    </div>
  );
}
export const campaignOf = (x: MyClip) => campaign(x.campaign);

/* ── Clips ───────────────────────────────────────────────────────────────── */
/** ClipThumb, plus the clips that exist only on this page. */
export function Thumb({ x, list, className = '' }: { x: MyClip; list?: string[]; className?: string }) {
  const { t, p } = useApp();
  const { setSheet } = useClipper();
  if (!x.local) return <ClipThumb x={x} list={list} audience="clipper" glyph="sm" className={className} />;
  return (
    <button type="button" onClick={() => setSheet({ kind: 'watch', id: x.id })} aria-label={t(`شاهد: ${x.title.ar}`, `Watch: ${p(x.title)}`)} className={cx('group/th relative block aspect-[9/16] overflow-hidden rounded-[8px] bg-ink', className)}>
      <Poster media={x.media} className="transition-transform duration-300 ease-out-soft group-hover/th:scale-[1.05]" />
      <span className="absolute inset-0 m-auto grid size-6 place-items-center rounded-full bg-surface/92 text-blue-700"><Icon name="play" size={12} /></span>
    </button>
  );
}

/** Approved views carry their source and time (BR-4.6). An unapproved reading is never shown to a clipper (BR-4.3). */
export function ViewsNote({ x, className = '' }: { x: MyClip; className?: string }) {
  const { t } = useApp();
  if (x.views) return <SourceTag source={x.source} at={readAt(x)} className={className} />;
  return <span className={cx('inline-block text-micro leading-snug text-muted', className)}>{x.status === 'rejected' ? t('لا تُحتسب مشاهداته', 'Its views are not counted') : t('تظهر المشاهدات بعد اعتمادها', 'Views appear once approved')}</span>;
}

type StepState = 'done' | 'now' | 'next' | 'stop';
export interface Step { label: string; note: string; state: StepState }
/** Submitted, reviewed, reading approved, on hold, available: the same five words everywhere. */
export function useSteps(x: MyClip): Step[] {
  const { t } = useApp();
  const day = useDay();
  const n = useNouns();
  const mineParts = partsOf(x.id);
  const last = mineParts[0];
  /* An earlier reading may be available while the latest is still on hold: then both steps say how much. */
  const before = last?.released ? [] : mineParts.filter((r) => r.released);
  const ready = before.reduce((s, r) => s + r.amount, 0);
  const submitted: Step = { label: t('سُلّم', 'Submitted'), note: day(x.postedAt), state: 'done' };
  const rest = (from: number): Step[] => [
    { label: t('اعتماد القراءة', 'Reading approval'), note: t('بعد القبول', 'After acceptance'), state: 'next' as const },
    { label: t('قيد الانتظار', 'On hold'), note: t('3 أيام', '3 days'), state: 'next' as const },
    { label: t('متاح', 'Available'), note: t('للسحب', 'To withdraw'), state: 'next' as const },
  ].slice(from);
  if (x.status === 'review') return [submitted, { label: t('المراجعة', 'Review'), note: x.waitingHours ? t(`منذ ${n.hours(x.waitingHours)}`, `For ${n.hours(x.waitingHours)}`) : t('بدأت الآن', 'Just started'), state: 'now' }, ...rest(0)];
  if (x.status === 'changes') return [submitted, { label: t('طُلب تعديل', 'Edit requested'), note: day(x.reviewedAt ?? x.postedAt), state: 'now' }, ...rest(0)];
  if (x.status === 'rejected') return [submitted, { label: t('رُفض', 'Rejected'), note: day(x.reviewedAt ?? x.postedAt), state: 'stop' }];
  return [
    submitted,
    { label: t('رُوجع وقُبل', 'Reviewed, accepted'), note: day(x.reviewedAt ?? x.postedAt), state: 'done' },
    { label: t('اعتُمدت القراءة', 'Reading approved'), note: last ? day(last.approvedAt) : '', state: 'done' },
    { label: t('قيد الانتظار', 'On hold'), note: !last ? '' : ready ? t(`${formatAmount(last.amount)} حتى ${day(last.releaseAt)}`, `${formatAmount(last.amount)} until ${day(last.releaseAt)}`) : t(`حتى ${day(last.releaseAt)}`, `Until ${day(last.releaseAt)}`), state: last?.released ? 'done' : 'now' },
    ready ? { label: t('متاح', 'Available'), note: t(`${formatAmount(ready)} منذ ${day(before[0]!.releaseAt)}`, `${formatAmount(ready)} since ${day(before[0]!.releaseAt)}`), state: 'done' }
      : { label: t('متاح', 'Available'), note: last ? (last.released ? day(last.releaseAt) : t(`في ${day(last.releaseAt)}`, `On ${day(last.releaseAt)}`)) : '', state: last?.released ? 'done' : 'next' },
  ];
}
/** Upright on phones, along the line on wide screens. State is said in words, not only by the mark. */
export function Timeline({ steps, upright = false }: { steps: Step[]; upright?: boolean }) {
  const { t } = useApp();
  const said: Record<StepState, string> = { done: t('تمّ', 'Done'), now: t('الآن', 'Now'), next: t('لاحقاً', 'Later'), stop: t('توقف هنا', 'Stopped here') };
  return (
    <ol className={cx('grid', !upright && 'md:auto-cols-[minmax(0,150px)] md:grid-flow-col')}>
      {steps.map((s, i) => {
        const end = i === steps.length - 1;
        const filled = steps[i + 1] && steps[i + 1]!.state !== 'next';
        return (
          <li key={s.label} aria-current={s.state === 'now' ? 'step' : undefined} className={cx('relative flex gap-3 pb-4', !upright && 'md:block md:pe-3 md:pb-0', end && 'pb-0')}>
            {!end && <span aria-hidden="true" className={cx('absolute start-[9px] top-6 bottom-1 w-0.5', !upright && 'md:start-7 md:end-2 md:top-[9px] md:bottom-auto md:h-0.5 md:w-auto', filled ? 'bg-blue-600' : 'bg-line')} />}
            <span aria-hidden="true" className={cx('grid size-5 shrink-0 place-items-center rounded-full',
              s.state === 'done' ? 'bg-blue-600 text-surface' : s.state === 'now' ? 'bg-surface ring-[5px] ring-inset ring-blue-600' : s.state === 'stop' ? 'bg-no-fg text-surface' : 'bg-surface ring-2 ring-inset ring-line')}>
              {s.state === 'done' && <Icon name="check" size={13} strokeWidth={3} />}{s.state === 'stop' && <Icon name="x" size={12} strokeWidth={3} />}
            </span>
            <span className={cx('leading-snug', !upright && 'md:mt-2 md:block')}>
              <span className={cx('block text-small', s.state === 'next' ? 'text-muted' : 'font-semibold')}>{s.label}</span>
              <span className="block text-micro text-muted"><Txt>{s.note}</Txt><span className="sr-only">، {said[s.state]}</span></span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ── Sheets: fix, appeal, watch ──────────────────────────────────────────── */
export function Sheets() {
  const { t, p } = useApp();
  const { sheet, setSheet, find } = useClipper();
  const x = sheet ? find(sheet.id) : undefined;
  const close = () => setSheet(null);
  if (!sheet || !x) return null;
  if (sheet.kind === 'fix') return <FixSheet key={x.id} x={x} onClose={close} />;
  if (sheet.kind === 'appeal') return <AppealSheet key={x.id} x={x} onClose={close} />;
  return (
    <Dialog open onClose={close} title={p(x.title)}>
      <div className="grid justify-items-center gap-4">
        <ClipPlayer media={x.media} label={p(x.title)} active eager className="aspect-[9/16] w-full max-w-[270px]"><PlaceholderTag className="absolute start-2.5 top-4" /></ClipPlayer>
        <p className="flex flex-wrap items-center justify-center gap-3 text-small text-muted"><ClipStatusBadge s={x.status} /><PlatformTag name={x.platform} /><span>{p(campaignOf(x).name)}</span></p>
      </div>
    </Dialog>
  );
}

export function TimeLeft({ hours, className = '' }: { hours: number; className?: string }) {
  const { t } = useApp();
  const n = useNouns();
  return <span className={cx('inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-chip bg-wait-bg px-2 text-micro font-semibold text-wait-fg', className)}><Icon name="clock" size={14} /><span><Txt>{t(`تبقّت ${n.hours(hours)}`, `${n.hours(hours)} left`)}</Txt></span></span>;
}
function Check({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-[15px]">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className={cx('grid size-6 shrink-0 place-items-center rounded-[7px] transition-colors duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus', on ? 'bg-blue-600 text-surface' : 'bg-surface ring-[1.5px] ring-inset ring-muted/60')}>{on && <Icon name="check" size={16} strokeWidth={2.6} />}</span>
      <span>{children}</span>
    </label>
  );
}
export { Check };

function FixSheet({ x, onClose }: { x: MyClip; onClose: () => void }) {
  const { t, p } = useApp();
  const { resubmit } = useClipper();
  const demo = useDemoAction();
  const [done, setDone] = useState(false);
  const [note, setNote] = useState('');
  const send = () => { resubmit(x.id); onClose(); demo('أُعيد تسليم المقطع، وعاد إلى المراجعة.', 'The clip was resubmitted and is back under review.'); };
  return (
    <Dialog open onClose={onClose} title={t('ما يلزم تعديله', 'What to change')}
      footer={<Button s="lg" className="w-full md:w-auto" disabled={!done} onClick={send}>{t('عدّلته، أعد التسليم', 'It is fixed, resubmit')}</Button>}>
      <div className="grid gap-5">
        <div className="flex gap-4">
          <span className="relative block aspect-[9/16] w-[84px] shrink-0 overflow-hidden rounded-[8px] bg-ink"><Poster media={x.media} /></span>
          <div className="grid min-w-0 content-start gap-1.5">
            <p className="d-4">{p(x.title)}</p>
            <p className="flex flex-wrap items-center gap-x-3 text-small text-muted"><PlatformTag name={x.platform} /><span>{p(campaignOf(x).name)}</span></p>
            {!!x.fixHours && <TimeLeft hours={x.fixHours} className="justify-self-start" />}
          </div>
        </div>
        {x.reason && <div className="border-s-[3px] border-blue-600 ps-3.5"><p className="text-micro text-muted">{t('ملاحظة المراجعة', 'Review note')}</p><p className="font-semibold">{p(x.reason.text)}</p><p className="text-[15px]">{p(x.reason.note)}</p></div>}
        <div className="border-y border-line-soft py-1"><Check on={done} onChange={setDone}>{t('أضفت الوسم في وصف المقطع على إنستغرام', 'I added the tag to the caption on Instagram')}</Check></div>
        <Field label={t('ملاحظة لمن يراجع (اختياري)', 'Note for the review (optional)')} hint={t('عدّل المقطع على المنصة تحت الرابط نفسه. لا يتغيّر الرابط هنا.', 'Edit the clip on the platform under the same link. The link cannot change here.')}>
          {(ids) => <Textarea {...ids} value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} />}
        </Field>
      </div>
    </Dialog>
  );
}
function AppealSheet({ x, onClose }: { x: MyClip; onClose: () => void }) {
  const { t, p } = useApp();
  const day = useDay();
  const { appeal } = useClipper();
  const demo = useDemoAction();
  const [body, setBody] = useState('');
  const [tried, setTried] = useState(false);
  const short = body.trim().length < 15;
  const send = () => { if (short) { setTried(true); return; } appeal(x.id); onClose(); demo('أُرسل اعتراضك.', 'Your appeal was sent.'); };
  return (
    <Dialog open onClose={onClose} title={t('الاعتراض على الرفض', 'Appeal the rejection')} footer={<Button s="lg" className="w-full md:w-auto" onClick={send}>{t('أرسل الاعتراض', 'Send the appeal')}</Button>}>
      <div className="grid gap-5">
        {x.reason && <div className="border-s-[3px] border-no-fg ps-3.5"><p className="text-micro text-muted">{t('سبب الرفض', 'Reason for rejection')}</p><p className="font-semibold">{p(x.reason.text)}</p><p className="text-[15px]"><Txt>{p(x.reason.note)}</Txt></p></div>}
        <Field label={t('لماذا ترى القرار خطأ؟', 'Why do you think the decision is wrong?')} error={tried && short ? t('اكتب جملة واحدة على الأقل توضّح اعتراضك.', 'Write at least one sentence that explains your appeal.') : undefined} hint={t('اذكر ما يثبت كلامك. يُقبل اعتراض واحد على كل قرار.', 'Say what proves it. One appeal is taken per decision.')}>
          {(ids) => <Textarea {...ids} className="min-h-32" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} />}
        </Field>
        <p className="text-small text-muted"><Txt>{t(`يقرأ اعتراضك شخص لم يشارك في القرار الأول. آخر موعد: ${day(addDays(x.reviewedAt ?? x.postedAt, APPEAL_DAYS))}.`, `Someone who took no part in the first decision reads it. Last day: ${day(addDays(x.reviewedAt ?? x.postedAt, APPEAL_DAYS))}.`)}</Txt></p>
      </div>
    </Dialog>
  );
}

/* ── Header action and its phone form ────────────────────────────────────── */
export function SubmitLink({ className = '' }: { className?: string }) {
  const { t, href } = useApp();
  return <a href={href('clipper', 'submit')} className={buttonClass('primary', 'md', className)}><Icon name="plus" size={18} />{t('سلّم مقطعاً', 'Submit a clip')}</a>;
}
/** On phones the main action floats above the tab bar, where the thumb is. It steps aside while `under` would be covered by it. */
export function SubmitFloat({ under = null }: { under?: HTMLElement | null }) {
  const { t, href } = useApp();
  const [aside, setAside] = useState(false);
  useEffect(() => {
    if (!under) return;
    const io = new IntersectionObserver(([e]) => setAside(!!e?.isIntersecting), { rootMargin: '-82% 0px 0px' });
    io.observe(under);
    return () => { io.disconnect(); setAside(false); };
  }, [under]);
  return <><div aria-hidden="true" className="h-15 md:hidden" /><a href={href('clipper', 'submit')} className={buttonClass('primary', 'md', cx('fixed end-4 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 h-12 shadow-float md:hidden', aside && 'invisible'))}><Icon name="plus" size={19} />{t('سلّم مقطعاً', 'Submit a clip')}</a></>;
}
export function MoreLink({ to, children, onClick }: { to: string; children: ReactNode; onClick?: () => void }) {
  return <a href={to} onClick={onClick} className="inline-flex min-h-9 items-center gap-1 rounded-chip px-1 text-small font-semibold text-blue-700 hover:underline">{children}<Icon name="chevron" size={15} /></a>;
}

/** Rows glide to their new place when a list is sorted or filtered. Transform and opacity only. */
export function useFlip<T extends HTMLElement>(dep: string) {
  const { motion } = useApp();
  const ref = useRef<T>(null);
  const prev = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const next = new Map<string, number>();
    for (const el of box.querySelectorAll<HTMLElement>('[data-flip]')) {
      const key = el.dataset.flip!; const y = el.offsetTop; const before = prev.current.get(key);
      next.set(key, y);
      if (motion === 'calm' || !prev.current.size || before === y) continue;
      el.animate(before === undefined ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translateY(${before - y}px)` }, { transform: 'none' }], { duration: before === undefined ? 200 : 320, easing: 'cubic-bezier(0.2,0.7,0.2,1)' });
    }
    prev.current = next;
  }, [dep, motion]);
  return ref;
}
export { Percent };
