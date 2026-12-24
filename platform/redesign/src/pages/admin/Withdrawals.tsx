import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, clip, clipReward, type Clip, type Pair } from '@/data/demo';
import { formatAmount, formatCount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Badge, Button, cx, Field, Input, Money, Segmented, Select, Textarea, useDemoAction, type Tone } from '@/ui/kit';
import { ClipThumb, Poster } from '@/video/viewer';
import { Avatar, logAudit, ME, NOW, PEOPLE, Th, useTable, When, type PersonId } from './System';
import { counted, Drawer, DrawerTitle, FilterBar, Handle, HOURS, takeAim, useAdmin, useMedia, type Forms } from './shared';

/* ── Requests. Each amount is exactly the reward of the clips it came from. ─────────────── */
export type Stage = 'approve' | 'pay' | 'paid' | 'rejected';
export interface Request {
  id: string; handle: string; stage: Stage; at: string; clips: string[]; holder: Pair; bank: Pair; last4: string;
  /** Who accepted the clips behind the balance: that person may not handle the request (BR-1.2). */
  acceptedBy: PersonId;
  nameMatches: boolean; flag: boolean;
  approvedBy?: PersonId; approvedAt?: string; paidBy?: PersonId; paidAt?: string; reference?: string;
  rejectedBy?: PersonId; rejectedAt?: string; reason?: Pair | string;
}
const R = (x: Partial<Request> & Pick<Request, 'id' | 'handle' | 'stage' | 'at' | 'clips' | 'holder' | 'bank' | 'last4'>): Request => ({ acceptedBy: 'sara', nameMatches: true, flag: false, ...x });
const bank = { ahli: { ar: 'حساب بنكي', en: 'Bank account' }, wallet: { ar: 'محفظة رقمية', en: 'Digital wallet' } };
const holder = { rayan: { ar: 'ريان م.', en: 'Rayan M.' }, layan: { ar: 'ليان ع.', en: 'Layan A.' }, majed: { ar: 'ماجد ح.', en: 'Majed H.' }, noura: { ar: 'نورة س.', en: 'Noura S.' }, sami: { ar: 'سامي ق.', en: 'Sami Q.' } };
export const REQUESTS: Request[] = [
  R({ id: 'W-116', handle: '@sami.demo', stage: 'approve', at: '2026-12-22T18:05', clips: ['c19'], holder: holder.sami, bank: bank.ahli, last4: '7730', flag: true }),
  R({ id: 'W-117', handle: '@majed.demo', stage: 'approve', at: '2026-12-23T19:10', clips: ['c21', 'c03'], holder: holder.majed, bank: bank.ahli, last4: '2046', acceptedBy: 'abdullah' }),
  R({ id: 'W-118', handle: '@noura.demo', stage: 'approve', at: '2026-12-24T08:20', clips: ['c22'], holder: holder.noura, bank: bank.wallet, last4: '9152' }),
  R({ id: 'W-114', handle: '@rayan.demo', stage: 'pay', at: '2026-12-22T21:44', clips: ['c01'], holder: holder.rayan, bank: bank.ahli, last4: '4821', approvedBy: 'hind', approvedAt: '2026-12-24T09:12' }),
  R({ id: 'W-115', handle: '@layan.demo', stage: 'pay', at: '2026-12-23T10:30', clips: ['c02'], holder: holder.layan, bank: bank.ahli, last4: '6614', approvedBy: 'abdullah', approvedAt: '2026-12-24T12:41' }),
  R({ id: 'W-113', handle: '@majed.demo', stage: 'paid', at: '2026-12-22T09:00', clips: ['c09', 'c24'], holder: holder.majed, bank: bank.ahli, last4: '2046', approvedBy: 'hind', approvedAt: '2026-12-23T10:15', paidBy: 'abdullah', paidAt: '2026-12-23T15:20', reference: 'SIM-0113' }),
  R({ id: 'W-111', handle: '@noura.demo', stage: 'paid', at: '2026-12-20T13:12', clips: ['c05', 'c10'], holder: holder.noura, bank: bank.wallet, last4: '9152', approvedBy: 'abdullah', approvedAt: '2026-12-21T09:40', paidBy: 'hind', paidAt: '2026-12-21T12:05', reference: 'SIM-0111' }),
  R({ id: 'W-109', handle: '@rayan.demo', stage: 'paid', at: '2026-12-18T20:26', clips: ['c04', 'c08'], holder: holder.rayan, bank: bank.ahli, last4: '4821', approvedBy: 'abdullah', approvedAt: '2026-12-19T10:02', paidBy: 'hind', paidAt: '2026-12-19T14:30', reference: 'SIM-0109' }),
  R({ id: 'W-108', handle: '@layan.demo', stage: 'paid', at: '2026-12-17T11:50', clips: ['c07', 'c17'], holder: holder.layan, bank: bank.ahli, last4: '6614', approvedBy: 'hind', approvedAt: '2026-12-18T09:25', paidBy: 'abdullah', paidAt: '2026-12-18T16:10', reference: 'SIM-0108' }),
  R({ id: 'W-106', handle: '@sami.demo', stage: 'paid', at: '2026-12-15T17:33', clips: ['c06'], holder: holder.sami, bank: bank.ahli, last4: '7730', approvedBy: 'hind', approvedAt: '2026-12-16T11:00', paidBy: 'abdullah', paidAt: '2026-12-16T13:45', reference: 'SIM-0106' }),
  R({ id: 'W-110', handle: '@sami.demo', stage: 'rejected', at: '2026-12-19T22:08', clips: ['c11'], holder: { ar: 'خالد ن.', en: 'Khalid N.' }, bank: bank.wallet, last4: '3398', nameMatches: false, rejectedBy: 'hind', rejectedAt: '2026-12-20T10:20', reason: { ar: 'اسم المستلم لا يطابق اسم حسابك. أضف وسيلة صرف باسمك ثم أعد الطلب.', en: 'The recipient’s name is not the name on your account. Add a payout method in your name, then ask again.' } }),
];
export const requestAmount = (r: Request) => r.clips.reduce((s, id) => s + clipReward(clip(id)).total, 0);
export const STAGE: Record<Stage, Pair & { tone: Tone }> = {
  approve: { ar: 'بانتظار الاعتماد', en: 'Waiting for approval', tone: 'wait' },
  pay: { ar: 'بانتظار الدفع', en: 'Waiting for payment', tone: 'info' },
  paid: { ar: 'مدفوعة', en: 'Paid', tone: 'ok' },
  rejected: { ar: 'مرفوضة', en: 'Rejected', tone: 'no' },
};
const ORDER: Stage[] = ['approve', 'pay', 'paid', 'rejected'];
const OPEN: Stage[] = ['approve', 'pay'];
const hoursSince = (at: string) => Math.max(0, Math.round((Date.parse(`${NOW}:00Z`) - Date.parse(`${at}:00Z`)) / 36e5));
/** 212,000 ÷ 1,000 × 5.00 (+ 20.00) */
const formula = (x: Clip) => { const c = campaign(x.campaign); return `${formatCount(x.views)} ÷ 1,000 × ${formatAmount(c.rate)}${c.model === 'hybrid' ? ` + ${formatAmount(c.fixed)}` : ''}`; };

/** Figures share a right edge in both directions, so their decimals line up. */
const NUM = '!text-end rtl:!text-start';
const DAYS: Forms = { one: 'يوم', two: 'يومان', few: 'أيام', many: 'يوماً', en: ['day', 'days'] };
const CLIPS_FROM: Forms = { one: 'مقطع واحد', two: 'مقطعان', few: 'مقاطع', many: 'مقطعاً', en: ['clip', 'clips'] };
type Filter = 'all' | Stage;
export function Withdrawals() {
  const { t, p, lang, motion } = useApp();
  const act = useDemoAction();
  const table = useTable();
  const beside = useMedia('(min-width: 1240px)');
  const { finish } = useAdmin();
  const [rows, setRows] = useState(REQUESTS);
  const [me, setMe] = useState<PersonId>(ME);
  const [filter, setFilter] = useState<Filter>('all');
  const [sel, setSel] = useState<string | null>(takeAim);
  const box = useRef<HTMLDivElement>(null);
  useFlip(box, rows.map((r) => r.id + r.stage).join() + filter, motion === 'full');

  const groups = ORDER.filter((s) => filter === 'all' || filter === s).map((s) => ({ s, items: rows.filter((r) => r.stage === s) }));
  const current = rows.find((r) => r.id === sel) ?? null;
  const total = (s: Stage) => rows.filter((r) => r.stage === s).reduce((a, r) => a + requestAmount(r), 0);
  const patch = (id: string, v: Partial<Request>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...v } : r)));
  const target = (r: Request) => ({ ar: `${r.id} · ${r.handle}`, en: `${r.id} · ${r.handle}` });

  const approve = (r: Request) => {
    patch(r.id, { stage: 'pay', approvedBy: me, approvedAt: NOW });
    logAudit({ who: me, kind: 'withdrawal', what: { ar: 'اعتُمد طلب سحب', en: 'Withdrawal approved' }, target: target(r), before: STAGE.approve, after: STAGE.pay, confirmed: true });
    act('اعتُمد الطلب، وينتظر الدفع من شخص آخر', 'Request approved; another person pays it');
  };
  const pay = (r: Request, reference: string) => {
    patch(r.id, { stage: 'paid', paidBy: me, paidAt: NOW, reference });
    logAudit({ who: me, kind: 'withdrawal', what: { ar: 'سُجّل دفع سحب', en: 'Withdrawal payment recorded' }, target: target(r), before: STAGE.pay, after: { ar: 'مدفوع (محاكاة)', en: 'Paid (simulated)' }, confirmed: true });
    finish(r.id);
    act('سُجّل الدفع بالمحاكاة', 'Payment recorded, simulated');
  };
  const reject = (r: Request, reason: string) => {
    patch(r.id, { stage: 'rejected', rejectedBy: me, rejectedAt: NOW, reason });
    logAudit({ who: me, kind: 'withdrawal', what: { ar: 'رُفض طلب سحب', en: 'Withdrawal rejected' }, target: target(r), before: STAGE[r.stage], after: { ar: 'مرفوض', en: 'Rejected' }, reason, confirmed: true });
    finish(r.id);
    act('رُفض الطلب وعاد المبلغ إلى رصيد الكليبر', 'Request rejected; the amount is back in the clipper’s balance');
  };

  const waited = (r: Request) => {
    if (!OPEN.includes(r.stage)) return null;
    const h = hoursSince(r.at);
    const text = h < 24 ? counted(h, HOURS, lang) : h < 48 ? t(`يوم و${counted(h - 24, HOURS, 'ar')}`, `1 day ${h - 24} h`) : counted(Math.floor(h / 24), DAYS, lang);
    return <span className={cx('text-micro whitespace-nowrap', h >= 36 ? 'font-semibold text-wait-fg' : 'text-muted')}>{t('ينتظر', 'Waiting')} {text}</span>;
  };
  const checks = (r: Request) => {
    const bad = r.flag ? t('بلاغ مفتوح', 'Open flag') : !r.nameMatches ? t('الاسم مختلف', 'Name differs') : '';
    return bad ? <span className="inline-flex items-center gap-1.5 font-semibold text-no-fg"><Icon name={r.flag ? 'flag' : 'alert'} size={15} />{bad}</span>
      : <span className="inline-flex items-center gap-1.5 text-muted"><Icon name="check" size={15} className="text-ok-fg" />{t('3 من 3', '3 of 3')}</span>;
  };
  const posters = (r: Request) => <span className="flex shrink-0" aria-hidden="true">{r.clips.map((id, i) => <span key={id} className={cx('relative block h-10 w-[23px] overflow-hidden rounded-[4px] bg-ink ring-2 ring-surface', i > 0 && '-ms-2.5')}><Poster media={clip(id).media} /></span>)}</span>;

  const pane = current && (
    <Pane key={current.id} r={current} me={me} onClose={() => setSel(null)} onApprove={() => approve(current)} onPay={(ref) => pay(current, ref)} onReject={(why) => reject(current, why)} onSwitch={setMe} />
  );
  return (
    <>
      <ScreenHead title={t('السحوبات', 'Withdrawals')} lead={t('يعتمد الطلب شخص، ويدفعه شخص آخر. كل المبالغ محاكاة.', 'One person approves a request, and another pays it. Every amount is simulated.')}
        actions={<div className="flex items-center gap-2"><span className="text-micro text-muted">{t('جرّب الخطوتين بصفة', 'Try both steps as')}</span><Segmented<PersonId> label={t('الشخص الذي ينفّذ', 'Who is acting')} value={me} onChange={setMe} options={(['abdullah', 'hind'] as const).map((k) => ({ v: k, label: <><Avatar id={k} className="!size-5" />{p(PEOPLE[k].name)}</> }))} /></div>} />

      <FilterBar<Filter> className="mb-3" label={t('المرحلة', 'Stage')} value={filter} onChange={setFilter}
        options={[{ v: 'all', label: t('كل المراحل', 'All stages'), count: rows.length }, ...ORDER.map((s) => ({ v: s, label: p(STAGE[s]), count: rows.filter((r) => r.stage === s).length }))]} />

      <div className={cx(motion === 'full' && 'transition-[padding] duration-300 ease-out-soft', beside && current && 'pe-[404px]')}>
        <div ref={box} className="min-w-0 overflow-hidden rounded-card bg-surface ring-1 ring-line">
          {table ? (
            <table className="w-full text-small leading-snug">
              <caption className="sr-only">{t('طلبات السحب بحسب المرحلة', 'Withdrawal requests by stage')}</caption>
              <thead className="border-b border-line text-micro text-muted"><tr><Th className="ps-5">{t('الكليبر', 'Clipper')}</Th><Th className={NUM}>{t('المبلغ', 'Amount')}</Th><Th>{t('وسيلة الصرف', 'Payout method')}</Th><Th>{t('وقت الطلب', 'Requested')}</Th><Th>{t('الفحوص', 'Checks')}</Th><Th className="pe-5">{t('الاعتماد ثم الدفع', 'Approval, then payment')}</Th></tr></thead>
              {groups.map(({ s, items }) => (
                <tbody key={s}>
                  <tr className="bg-paper"><th scope="colgroup" colSpan={6} className="border-y border-line-soft px-5 py-1.5 text-start font-normal"><span className="flex items-baseline gap-2.5"><span className="d-4 !text-[15px]">{p(STAGE[s])}</span><span className="fig text-micro text-muted">{items.length}</span><span className="ms-auto text-small"><Money v={total(s)} /></span></span></th></tr>
                  {items.length === 0 && <tr><td colSpan={6} className="border-b border-line-soft px-5 py-3 text-micro text-muted">{t('لا طلبات في هذه المرحلة.', 'No requests at this stage.')}</td></tr>}
                  {items.map((r) => (
                    <tr key={r.id} data-flip={r.id} onClick={() => setSel(r.id)} className={cx('cursor-pointer border-b border-line-soft', sel === r.id ? 'bg-blue-100/70' : 'bg-surface hover:bg-paper')}>
                      <th scope="row" className="py-1.5 ps-5 pe-3 text-start font-normal">
                        <button type="button" aria-pressed={sel === r.id} onClick={(e) => { e.stopPropagation(); setSel(r.id); }} className="flex items-center gap-3 rounded-[6px] text-start">{posters(r)}<span><Handle className="block font-semibold">{r.handle}</Handle><span className="block text-micro text-muted"><span className="fig font-medium">{r.id}</span></span></span></button>
                      </th>
                      <td className={cx('px-3', NUM)}><span className="fig text-[17px]">{formatAmount(requestAmount(r))}</span></td>
                      <td className="px-3 whitespace-nowrap"><span className="block">{p(r.bank)}</span><span className="block text-micro text-muted"><span className="fig font-medium">•••• {r.last4}</span></span></td>
                      <td className="px-3"><When at={r.at} className="block" />{waited(r)}</td>
                      <td className="px-3 whitespace-nowrap">{checks(r)}</td>
                      <td className="ps-3 pe-5"><Pair2 r={r} /></td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          ) : groups.map(({ s, items }) => (
            <section key={s}>
              <h2 className="flex items-baseline gap-2 border-b border-line-soft bg-paper px-4 py-2"><span className="d-4 !text-[15px]">{p(STAGE[s])}</span><span className="fig text-micro text-muted">{items.length}</span><span className="ms-auto text-small"><Money v={total(s)} /></span></h2>
              {items.length === 0 && <p className="border-b border-line-soft px-4 py-3 text-micro text-muted">{t('لا طلبات في هذه المرحلة.', 'No requests at this stage.')}</p>}
              <ul>{items.map((r) => (
                <li key={r.id} data-flip={r.id} className="border-b border-line-soft bg-surface">
                  <button type="button" onClick={() => setSel(r.id)} aria-haspopup="dialog" className="flex w-full items-center gap-3 px-4 py-2.5 text-start leading-snug">
                    {posters(r)}
                    <span className="min-w-0 flex-1"><Handle className="block truncate text-small font-semibold rtl:text-right">{r.handle}</Handle><span className="mt-0.5 block text-micro">{r.stage === 'approve' ? checks(r) : <Pair2 r={r} />}</span></span>
                    <span className="text-end"><span className="fig block text-[17px]">{formatAmount(requestAmount(r))}</span>{waited(r) ?? <When at={(r.paidAt ?? r.rejectedAt ?? r.at)} className="text-micro text-muted" />}</span>
                  </button>
                </li>
              ))}</ul>
            </section>
          ))}
        </div>
      </div>
      {pane}
    </>
  );
}

/** Two slots, filled by two different people. The whole rule in one glance. */
function Pair2({ r }: { r: Request }) {
  const { t, p } = useApp();
  if (r.stage === 'rejected') return <span className="inline-flex items-center whitespace-nowrap gap-2 text-micro text-muted"><Avatar id={r.rejectedBy!} />{t('رفضه', 'Rejected by')} {p(PEOPLE[r.rejectedBy!].name)}</span>;
  const slot = (id: PersonId | undefined, label: string) => id
    ? <span title={`${label}: ${p(PEOPLE[id].name)}`}><Avatar id={id} /><span className="sr-only">{label}: {p(PEOPLE[id].name)}</span></span>
    : <span title={label} className="size-6 rounded-full border border-dashed border-muted/60"><span className="sr-only">{label}: {t('لم يتم بعد', 'not yet')}</span></span>;
  return <span className="inline-flex items-center">{slot(r.approvedBy, t('اعتمده', 'Approved by'))}<span aria-hidden="true" className={cx('h-px w-4', r.paidBy ? 'bg-ink' : 'bg-line')} />{slot(r.paidBy, t('دفعه', 'Paid by'))}</span>;
}

function Pane({ r, me, onClose, onApprove, onPay, onReject, onSwitch }: { r: Request; me: PersonId; onSwitch: (id: PersonId) => void; onClose: () => void; onApprove: () => void; onPay: (reference: string) => void; onReject: (reason: string) => void }) {
  const { t, p, lang } = useApp();
  const [mode, setMode] = useState<'idle' | 'reject'>('idle');
  const [reference, setReference] = useState('');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  useEffect(() => { setMode('idle'); setTried(false); }, [r.stage, me]);
  const list = r.clips.map(clip);
  const amount = requestAmount(r);
  const conflict = r.acceptedBy === me;
  const second = r.stage === 'pay' && r.approvedBy === me;
  const blocked = r.flag ? t('على الكليبر بلاغ مفتوح. يُحسم البلاغ أولاً.', 'The clipper has an open flag. Decide it first.')
    : conflict ? t('قبلتَ أحد المقاطع التي جاء منها هذا الرصيد، فيتولى الطلب شخص آخر.', 'You accepted one of the clips this balance came from, so another person handles the request.')
      : second ? t('اعتمدتَ هذا الطلب، فيدفعه شخص آخر.', 'You approved this request, so another person pays it.') : '';
  const REASONS = [t('اسم المستلم لا يطابق صاحب الحساب', 'The recipient is not the account holder'), t('رقم الحساب غير صالح للتحويل', 'The account number cannot take a transfer'), t('طلب مكرر', 'Duplicate request')];

  const step = (n: number, label: string, id: PersonId | undefined, at: string | undefined, todo: string) => (
    <li className="flex min-w-0 flex-1 items-start gap-2.5">
      {id ? <Avatar id={id} className="!size-8 !text-small" /> : <span aria-hidden="true" className="fig grid size-8 shrink-0 place-items-center rounded-full border border-dashed border-muted/60 text-small text-muted">{n}</span>}
      <span className="min-w-0 leading-snug"><span className="block text-micro text-muted">{label}</span><span className={cx('block text-small', id ? 'font-semibold' : 'text-muted')}>{id ? p(PEOPLE[id].name) : todo}</span>{at && <When at={at} className="block text-micro text-muted" />}</span>
    </li>
  );
  const check = (ok: boolean, good: string, bad: string) => <li className={cx('flex items-center gap-2', !ok && 'font-semibold text-no-fg')}><Icon name={ok ? 'check' : 'alert'} size={16} className={ok ? 'text-ok-fg' : ''} />{ok ? good : bad}</li>;

  /* The other person's turn, offered where the rule stops this one. */
  const other: PersonId = me === 'abdullah' ? 'hind' : 'abdullah';
  const canSwitch = !r.flag && r.acceptedBy !== other && !(r.stage === 'pay' && r.approvedBy === other);
  const why = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <p id="wd-why" className="flex min-w-0 flex-1 basis-52 gap-2 text-small leading-snug font-medium text-wait-fg"><Icon name={r.flag ? 'flag' : 'users'} size={17} className="mt-0.5" />{blocked}</p>
      {canSwitch && <Button v="ghost" s="sm" className="max-md:!h-11" onClick={() => onSwitch(other)}>{t(`جرّب بصفة ${PEOPLE[other].name.ar}`, `Try as ${PEOPLE[other].name.en}`)}</Button>}
    </div>
  );
  let footer: ReactNode = null;
  if (mode === 'reject') footer = (
    <form className="grid gap-3" noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (code && note.trim().length >= 5) onReject(`${code}. ${note.trim()}`); }}>
      <Field label={t('سبب الرفض', 'Reason')} error={tried && !code ? t('اختر سبباً.', 'Choose a reason.') : undefined}>{(ids) => <Select {...ids} value={code} onChange={(e) => setCode(e.target.value)}><option value="">{t('اختر', 'Choose')}</option>{REASONS.map((x) => <option key={x}>{x}</option>)}</Select>}</Field>
      <Field label={t('ملاحظة للكليبر', 'Note to the clipper')} hint={t('يقرؤها الكليبر. لا تذكر فيها بلاغاً ولا ملاحظة داخلية.', 'The clipper reads it. Do not mention a flag or an internal note.')} error={tried && note.trim().length < 5 ? t('اكتب ما على الكليبر فعله.', 'Write what the clipper should do.') : undefined}>{(ids) => <Textarea {...ids} value={note} onChange={(e) => setNote(e.target.value)} className="!min-h-16" />}</Field>
      <div className="flex gap-2"><Button type="submit" v="danger" className="flex-1">{t('ارفض وأعد المبلغ', 'Reject and return it')}</Button><Button v="secondary" onClick={() => setMode('idle')}>{t('إلغاء', 'Cancel')}</Button></div>
    </form>
  );
  else if (r.stage === 'approve') footer = (
    <div className="grid gap-2.5">
      {blocked ? why : <p className="text-micro text-muted">{t('بعد الاعتماد لا يستطيع الكليبر إلغاء الطلب، ويبقى الدفع لشخص آخر.', 'Once approved, the clipper can no longer cancel it, and another person pays it.')}</p>}
      <div className="flex gap-2"><Button className="flex-1" disabled={!!blocked} aria-describedby={blocked ? 'wd-why' : undefined} onClick={onApprove}>{t('اعتمد الطلب', 'Approve the request')}</Button><Button v="danger" disabled={conflict} onClick={() => setMode('reject')}>{t('ارفض', 'Reject')}</Button></div>
    </div>
  );
  else if (r.stage === 'pay') footer = (
    <form className="grid gap-3" noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (reference.trim()) onPay(reference.trim()); }}>
      {blocked ? why : <Field label={t('مرجع الدفع', 'Payment reference')} hint={t('محاكاة: اكتب أي مرجع. يراه الكليبر.', 'Simulated: enter any reference. The clipper sees it.')} error={tried && !reference.trim() ? t('اكتب مرجع الدفع.', 'Enter the payment reference.') : undefined}>{(ids) => <Input {...ids} dir="ltr" value={reference} onChange={(e) => setReference(e.target.value)} placeholder={`SIM-0${r.id.slice(2)}`} className="text-start" />}</Field>}
      <div className="flex gap-2"><Button type="submit" className="flex-1" disabled={!!blocked} aria-describedby={blocked ? 'wd-why' : undefined}>{t('سجّل الدفع', 'Record the payment')}</Button><Button v="danger" disabled={conflict} onClick={() => setMode('reject')}>{t('ارفض', 'Reject')}</Button></div>
    </form>
  );

  return (
    <Drawer id={r.id} open onClose={onClose} title={t(`طلب السحب ${r.id}`, `Withdrawal ${r.id}`)} footer={footer && <div className="w-full">{footer}</div>} head={
      <div className="grid gap-1.5">
        <div className="flex items-center gap-2"><Badge tone={STAGE[r.stage].tone}>{p(STAGE[r.stage])}</Badge><span className="fig text-micro font-medium text-muted">{r.id}</span></div>
        <div className="flex flex-wrap items-baseline gap-x-3"><Money v={amount} className="text-[26px]" sim /><Handle className="text-small font-semibold text-muted">{r.handle}</Handle></div>
      </div>}>
      <div className="grid gap-5"><ol className="flex items-start gap-3" aria-label={t('الاعتماد ثم الدفع', 'Approval, then payment')}>
        {r.stage === 'rejected' ? step(1, t('رفضه', 'Rejected by'), r.rejectedBy, r.rejectedAt, '') : <>{step(1, t('اعتمده', 'Approved by'), r.approvedBy, r.approvedAt, t('بانتظار الاعتماد', 'Not approved yet'))}<li aria-hidden="true" className={cx('mt-4 h-px w-5 shrink-0', r.paidBy ? 'bg-ink' : 'bg-line')} />{step(2, t('دفعه', 'Paid by'), r.paidBy, r.paidAt, t('شخص آخر', 'Someone else'))}</>}
      </ol>
      {r.reason && <p className="rounded-control bg-no-bg px-3 py-2 text-small leading-snug text-no-fg">{typeof r.reason === 'string' ? r.reason : p(r.reason)}</p>}

      <section>
        <DrawerTitle note={counted(list.length, CLIPS_FROM, lang)}>{t('من أين جاء الرصيد', 'Where the balance came from')}</DrawerTitle>
        <ul className="border-y border-line-soft">{list.map((x) => (
          <li key={x.id} className="flex items-center gap-3 border-b border-line-soft py-2 last:border-b-0">
            <ClipThumb x={x} list={r.clips} audience="agency" glyph="sm" className="w-11 shrink-0" />
            <div className="min-w-0 flex-1 leading-snug"><p className="truncate text-small font-semibold">{p(x.title)}</p><p className="truncate text-micro text-muted">{p(campaign(x.campaign).name)}</p><p dir="ltr" className="mt-0.5 text-start text-micro text-muted tabular-nums rtl:text-end">{formula(x)}</p></div>
            <span className="fig text-[15px]">{formatAmount(clipReward(x).total)}</span>
          </li>
        ))}</ul>
        <p className="flex items-baseline justify-between pt-2 text-small font-semibold"><span>{t('المجموع يساوي مبلغ الطلب', 'Adds up to the request')}</span><span className="fig text-[15px]">{formatAmount(amount)}</span></p>
      </section>

      <section className="text-small">
        <div><DrawerTitle>{t('الفحوص', 'Checks')}</DrawerTitle><ul className="grid gap-1 leading-snug">
          {check(true, t('الكليبر معتمد', 'The clipper is approved'), '')}
          {check(r.nameMatches, t(`اسم المستلم مطابق: ${r.holder.ar}`, `Recipient matches: ${r.holder.en}`), t(`الاسم يختلف عن صاحب الحساب: ${r.holder.ar}`, `Differs from the account holder: ${r.holder.en}`))}
          {check(!r.flag, t('لا بلاغ مفتوح', 'No open flag'), t('بلاغ مفتوح: قفزة مشاهدات بين قراءتين', 'Open flag: views jumped between two readings'))}
        </ul></div>
        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line-soft pt-3"><div><dt className="text-micro text-muted">{t('وسيلة الصرف', 'Payout method')}</dt><dd>{p(r.bank)} <span className="fig text-micro font-medium">•••• {r.last4}</span></dd></div><div><dt className="text-micro text-muted">{r.reference ? t('مرجع الدفع', 'Payment reference') : t('وقت الطلب', 'Requested')}</dt><dd>{r.reference ? <span className="fig font-medium">{r.reference}</span> : <When at={r.at} />}</dd></div></dl>
      </section></div>
    </Drawer>
  );
}

/** Rows glide to their new place when a decision or a filter reorders them. Transform only. */
export function useFlip(box: React.RefObject<HTMLElement | null>, key: string, on: boolean) {
  const last = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const base = el.getBoundingClientRect().top;
    const next = new Map<string, number>();
    el.querySelectorAll<HTMLElement>('[data-flip]').forEach((row) => {
      const id = row.dataset.flip!, y = row.getBoundingClientRect().top - base, before = last.current.get(id);
      next.set(id, y);
      if (on && before !== undefined && Math.abs(before - y) > 1) row.animate([{ transform: `translateY(${before - y}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    });
    last.current = next;
  }, [box, key, on]);
}
