import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, campaigns, clip, clipReward, formatDay, type MediaKey, type Pair } from '@/data/demo';
import { formatAmount, rewardFor } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Badge, Button, cx, Dialog, Empty, Field, Input, Select, Tag, Textarea, useDemoAction } from '@/ui/kit';
import { clippers, moneyNow } from './nav';
import { counted, FilterBar, Handle, Thumb, ThumbIcon, type Forms } from './shared';
import { Avatar, logAudit, ME, NOW, PEOPLE, Th, useTable, When, type PersonId } from './System';
import { REQUESTS, requestAmount } from './Withdrawals';

/* ── Accounts (BR-6.1). Every balance below is derived from the campaigns and the requests. ─ */
type Account = 'external' | 'client_funding' | 'campaign_budget' | 'campaign_reserved' | 'clipper_pending' | 'clipper_available' | 'clipper_withdrawing' | 'payout_clearing' | 'agency_fees' | 'vat_payable';
const ACC: Record<Account, Pair> = {
  external: { ar: 'خارج النظام: ما سدّده العملاء', en: 'Outside the system: what clients paid' },
  client_funding: { ar: 'تمويل لم يُخصَّص لحملة', en: 'Funding not assigned to a campaign' },
  campaign_budget: { ar: 'ميزانيات الحملات', en: 'Campaign budgets' },
  campaign_reserved: { ar: 'محجوز للمراجعة', en: 'Reserved for review' },
  clipper_pending: { ar: 'مكافآت قيد الانتظار', en: 'Pending rewards' },
  clipper_available: { ar: 'متاح للكليبرز', en: 'Available to clippers' },
  clipper_withdrawing: { ar: 'قيد السحب', en: 'Being withdrawn' },
  payout_clearing: { ar: 'مدفوع للكليبرز', en: 'Paid to clippers' },
  agency_fees: { ar: 'عمولة الوكالة', en: 'Agency fees' },
  vat_payable: { ar: 'ضريبة القيمة المضافة', en: 'VAT' },
};
const SHORT: Partial<Record<Account, Pair>> = { external: { ar: 'خارج النظام', en: 'Outside the system' }, client_funding: { ar: 'تمويل العملاء', en: 'Client funding' } };
const GROUPS: { id: string; title: Pair; color: string; acc: Account[] }[] = [
  { id: 'clients', title: { ar: 'أموال العملاء المحفوظة', en: 'Client funds held' }, color: 'bg-blue-600', acc: ['client_funding', 'campaign_budget', 'campaign_reserved'] },
  { id: 'clippers', title: { ar: 'مكافآت الكليبرز', en: 'Clippers’ rewards' }, color: 'bg-blue-300', acc: ['clipper_pending', 'clipper_available', 'clipper_withdrawing', 'payout_clearing'] },
  { id: 'agency', title: { ar: 'الوكالة والضريبة', en: 'Agency and tax' }, color: 'bg-ink', acc: ['agency_fees', 'vat_payable'] },
];

/* Demo only: neither the agency's fee nor the tax base has been decided. */
const FEE = 0.1, VAT = 0.15;
const feeOf = (budget: number) => Math.floor(budget * FEE);
const vatOf = (budget: number) => Math.floor(feeOf(budget) * VAT);
const PENDING = 231000;
const UNASSIGNED = 300000;
const sum = (f: (x: (typeof campaigns)[number]) => number) => campaigns.reduce((s, x) => s + f(x), 0);
const BASE: Record<Account, number> = (() => {
  const b = {
    client_funding: UNASSIGNED,
    campaign_budget: sum((x) => x.budget - x.spent - x.reserved),
    campaign_reserved: sum((x) => x.reserved),
    clipper_pending: PENDING,
    clipper_available: moneyNow.due - PENDING,
    clipper_withdrawing: moneyNow.withdrawing,
    payout_clearing: clippers.reduce((s, x) => s + x.paid, 0),
    agency_fees: sum((x) => feeOf(x.budget)),
    vat_payable: sum((x) => vatOf(x.budget)),
  };
  return { external: -Object.values(b).reduce((s, v) => s + v, 0), ...b };
})();

/* ── Entries. One transaction, two sides that are always equal. ─────────────────────────── */
type Kind = 'funding_recorded' | 'funding_voided' | 'campaign_funded' | 'reward_reserved' | 'reserve_released' | 'reward_accrued' | 'reward_released' | 'reward_reversed' | 'withdrawal_requested' | 'withdrawal_paid' | 'withdrawal_rejected' | 'manual_adjustment';
type Group = 'funding' | 'reward' | 'withdrawal' | 'reversal';
const KIND: Record<Kind, Pair & { g: Group }> = {
  funding_recorded: { ar: 'سُجّلت دفعة عميل', en: 'Client payment recorded', g: 'funding' },
  funding_voided: { ar: 'أُلغيت دفعة سُجّلت بالخطأ', en: 'Payment recorded by mistake voided', g: 'reversal' },
  campaign_funded: { ar: 'مُوّلت حملة', en: 'Campaign funded', g: 'funding' },
  reward_reserved: { ar: 'حُجز مبلغ لقراءة', en: 'Amount reserved for a reading', g: 'reward' },
  reserve_released: { ar: 'فُكّ حجز', en: 'Reserve released', g: 'reward' },
  reward_accrued: { ar: 'احتُسبت مكافأة', en: 'Reward counted', g: 'reward' },
  reward_released: { ar: 'أُتيحت مكافأة', en: 'Reward made available', g: 'reward' },
  reward_reversed: { ar: 'عُكست مكافأة', en: 'Reward reversed', g: 'reversal' },
  withdrawal_requested: { ar: 'طُلب سحب', en: 'Withdrawal requested', g: 'withdrawal' },
  withdrawal_paid: { ar: 'دُفع سحب', en: 'Withdrawal paid', g: 'withdrawal' },
  withdrawal_rejected: { ar: 'رُفض سحب', en: 'Withdrawal refused', g: 'withdrawal' },
  manual_adjustment: { ar: 'قيد معاكس من المالك', en: 'Opposite entry by the owner', g: 'reversal' },
};
const GROUP_NAME: Record<'all' | Group, Pair> = { all: { ar: 'كل القيود', en: 'All entries' }, funding: { ar: 'التمويل', en: 'Funding' }, reward: { ar: 'المكافآت', en: 'Rewards' }, withdrawal: { ar: 'السحب', en: 'Withdrawals' }, reversal: { ar: 'قيود معاكسة', en: 'Reversals' } };
interface Line { acc: Account; amount: number }
interface Entry { id: string; at: string; kind: Kind; by: PersonId; camp?: string; party: string | Pair; media?: MediaKey; debit: Line[]; credit: Line[]; source: { label: Pair; sub?: string }; note?: Pair | string; reverses?: string; reversedBy?: string; can?: boolean }

const one = (acc: Account, amount: number): Line[] => [{ acc, amount }];
const wd = (id: string, no: string, step: 'ask' | 'paid' | 'no'): Entry => {
  const r = REQUESTS.find((x) => x.id === id)!;
  const a = requestAmount(r);
  return {
    id: no, party: r.handle, source: { label: { ar: `طلب السحب ${id}`, en: `Withdrawal ${id}` }, sub: 'withdrawals' },
    ...(step === 'ask' ? { at: r.at, kind: 'withdrawal_requested' as const, by: 'system' as const, debit: one('clipper_available', a), credit: one('clipper_withdrawing', a) }
      : step === 'paid' ? { at: r.paidAt!, kind: 'withdrawal_paid' as const, by: r.paidBy!, debit: one('clipper_withdrawing', a), credit: one('payout_clearing', a) }
        : { at: r.rejectedAt!, kind: 'withdrawal_rejected' as const, by: r.rejectedBy!, debit: one('clipper_withdrawing', a), credit: one('clipper_available', a), note: r.reason }),
  };
};
const reading = (no: string, id: string, at: string, from: number, by: PersonId = 'system'): Entry => {
  const x = clip(id), c = campaign(x.campaign);
  const a = rewardFor(x.views, c).total - (from ? rewardFor(from, c).total : 0);
  return { id: no, at, kind: 'reward_accrued', by, camp: c.id, party: x.handle, media: x.media, debit: one('campaign_reserved', a), credit: one('clipper_pending', a), source: { label: { ar: 'قراءة معتمدة', en: 'Approved reading' }, sub: 'review' }, note: { ar: `من ${from.toLocaleString('en-US')} إلى ${x.views.toLocaleString('en-US')} مشاهدة`, en: `From ${from.toLocaleString('en-US')} to ${x.views.toLocaleString('en-US')} views` }, can: true };
};
const reserve = (no: string, id: string, at: string): Entry => {
  const x = clip(id), c = campaign(x.campaign), a = rewardFor(x.reading ?? 0, c).total;
  return { id: no, at, kind: 'reward_reserved', by: 'system', camp: c.id, party: x.handle, media: x.media, debit: one('campaign_budget', a), credit: one('campaign_reserved', a), source: { label: { ar: 'مقطع قيد المراجعة', en: 'Clip under review' }, sub: 'review' } };
};
const release = (no: string, id: string, at: string): Entry => {
  const x = clip(id), a = clipReward(x).total;
  return { id: no, at, kind: 'reward_released', by: 'system', camp: x.campaign, party: x.handle, media: x.media, debit: one('clipper_pending', a), credit: one('clipper_available', a), source: { label: { ar: 'انتهت مدة الحجز', en: 'Hold time ended' } }, note: { ar: 'بعد 3 أيام من اعتماد القراءة', en: '3 days after the reading was approved' } };
};
const orbit = campaign('orbit'), dunes = campaign('dunes');
const due = (b: number) => b + feeOf(b) + vatOf(b);
const RAW: Entry[] = [
  wd('W-118', 'L-2050', 'ask'), reserve('L-2049', 'c14', '2026-12-24T07:32'), reading('L-2051', 'c24', '2026-12-24T11:30', 52000, 'faisal'),
  wd('W-117', 'L-2047', 'ask'),
  { id: 'L-2045', at: '2026-12-23T17:48', kind: 'funding_voided', by: 'hind', party: dunes.client, media: dunes.media, debit: one('client_funding', UNASSIGNED), credit: one('external', UNASSIGNED), source: { label: { ar: 'يعاكس L-2036', en: 'Reverses L-2036' } }, note: { ar: 'سُجّلت الدفعة نفسها مرتين.', en: 'The same payment was recorded twice.' }, reverses: 'L-2036' },
  wd('W-113', 'L-2044', 'paid'), reserve('L-2042', 'c13', '2026-12-23T12:30'), reserve('L-2041', 'c20', '2026-12-23T07:40'),
  release('L-2039', 'c21', '2026-12-22T14:10'), wd('W-114', 'L-2040', 'ask'),
  { id: 'L-2036', at: '2026-12-22T11:26', kind: 'funding_recorded', by: 'hind', party: dunes.client, media: dunes.media, debit: one('external', UNASSIGNED), credit: one('client_funding', UNASSIGNED), source: { label: { ar: 'دفعة العميل', en: 'Client payment' }, sub: 'clients' }, reversedBy: 'L-2045' },
  { id: 'L-2035', at: '2026-12-22T11:20', kind: 'funding_recorded', by: 'hind', party: dunes.client, media: dunes.media, debit: one('external', UNASSIGNED), credit: one('client_funding', UNASSIGNED), source: { label: { ar: 'دفعة العميل', en: 'Client payment' }, sub: 'clients' }, can: true },
  wd('W-111', 'L-2031', 'paid'), wd('W-110', 'L-2028', 'no'), reading('L-2026', 'c19', '2026-12-19T16:05', 0, 'faisal'), wd('W-109', 'L-2024', 'paid'), wd('W-108', 'L-2021', 'paid'), wd('W-106', 'L-2014', 'paid'),
  { id: 'L-2011', at: '2026-12-15T09:15', kind: 'campaign_funded', by: 'hind', camp: 'orbit', party: orbit.client, media: orbit.media, debit: one('client_funding', due(orbit.budget)), credit: [{ acc: 'campaign_budget', amount: orbit.budget }, { acc: 'agency_fees', amount: feeOf(orbit.budget) }, { acc: 'vat_payable', amount: vatOf(orbit.budget) }], source: { label: { ar: 'شروط الحملة', en: 'Campaign terms' }, sub: 'campaigns' } },
  { id: 'L-2010', at: '2026-12-15T09:08', kind: 'funding_recorded', by: 'hind', camp: 'orbit', party: orbit.client, media: orbit.media, debit: one('external', due(orbit.budget)), credit: one('client_funding', due(orbit.budget)), source: { label: { ar: 'دفعة العميل', en: 'Client payment' }, sub: 'clients' } },
];
const ENTRIES = [...RAW].sort((a, b) => b.at.localeCompare(a.at));

const total = (l: Line[]) => l.reduce((s, x) => s + x.amount, 0);
const ENTRIES_N: Forms = { one: 'قيد واحد', two: 'قيدان', few: 'قيود', many: 'قيداً', other: 'قيد', en: ['entry', 'entries'] };
/** Figures share a right edge in both directions, so their decimals line up. */
const NUM = '!text-end rtl:!text-start';
const F = ({ v, className = '' }: { v: number; className?: string }) => <span className={cx('fig', className)}>{formatAmount(v)}</span>;

export function Money() {
  const { t, p, lang, motion, href } = useApp();
  const act = useDemoAction();
  const table = useTable();
  const [rows, setRows] = useState(ENTRIES);
  const [group, setGroup] = useState<'all' | Group>('all');
  const [camp, setCamp] = useState('all');
  const [acc, setAcc] = useState<Account | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [turn, setTurn] = useState<Entry | null>(null);
  const [full, setFull] = useState(false);

  // Balances move with the entries added in this visit, so the statement always adds up.
  const bal = useMemo(() => {
    const b = { ...BASE };
    rows.filter((r) => r.id.startsWith('L-3')).forEach((r) => { r.debit.forEach((l) => { b[l.acc] -= l.amount; }); r.credit.forEach((l) => { b[l.acc] += l.amount; }); });
    return b;
  }, [rows]);
  const list = rows.filter((r) => (group === 'all' || KIND[r.kind].g === group) && (camp === 'all' || r.camp === camp) && (!acc || [...r.debit, ...r.credit].some((l) => l.acc === acc))
    && (!q.trim() || `${r.id} ${typeof r.party === 'string' ? r.party : `${r.party.ar} ${r.party.en}`} ${r.source.label.ar} ${r.source.label.en}`.toLowerCase().includes(q.trim().toLowerCase())));
  const shown = full || list.length <= 12 ? list : list.slice(0, 12);
  const name = (a: Account) => p(SHORT[a] ?? ACC[a]);
  const credits = Object.entries(bal).reduce((s, [k, v]) => (k === 'external' ? s : s + v), 0);
  const party = (r: Entry) => (typeof r.party === 'string' ? <Handle>{r.party}</Handle> : p(r.party));

  const reverse = (r: Entry, why: string) => {
    const id = `L-30${String(rows.filter((x) => x.id.startsWith('L-3')).length + 1).padStart(2, '0')}`;
    setRows((all) => [{ id, at: NOW, kind: r.kind === 'reward_accrued' ? 'reward_reversed' : 'manual_adjustment', by: ME, camp: r.camp, party: r.party, media: r.media, debit: r.credit, credit: r.debit, source: { label: { ar: `يعاكس ${r.id}`, en: `Reverses ${r.id}` } }, note: why, reverses: r.id }, ...all.map((x) => (x.id === r.id ? { ...x, reversedBy: id, can: false } : x))]);
    logAudit({ who: ME, kind: 'ledger', what: { ar: 'سُجّل قيد معاكس', en: 'Opposite entry recorded' }, target: { ar: `${id} يعاكس ${r.id}`, en: `${id} reverses ${r.id}` }, reason: why, confirmed: true });
    setTurn(null); setGroup('all'); setCamp('all'); setAcc(null); setQ(''); setOpen(id);
    act('سُجّل القيد المعاكس، وبقي الأصل كما هو', 'Opposite entry recorded; the original stays as it is');
  };

  const sides = (r: Entry) => (
    <div className={cx('grid gap-3', motion === 'full' && 'animate-fade')}>
      <div className="grid gap-px overflow-hidden rounded-control bg-line ring-1 ring-line sm:grid-cols-2">
        {([['debit', t('مدين', 'Debit'), r.debit], ['credit', t('دائن', 'Credit'), r.credit]] as const).map(([k, label, lines]) => (
          <div key={k} className="flex flex-col bg-surface px-3.5 py-2.5 text-small leading-snug">
            <p className="mb-1 text-micro font-semibold text-muted">{label}</p>
            <ul className="grid gap-1">{lines.map((l) => <li key={l.acc} className="flex items-baseline justify-between gap-3"><span>{name(l.acc)}</span><F v={l.amount} /></li>)}</ul>
            <p className="mt-auto flex items-baseline justify-between gap-3 border-t border-line-soft pt-1.5 text-micro text-muted [ul+&]:mt-2"><span>{t('المجموع', 'Total')}</span><F v={total(lines)} className="text-small text-ink" /></p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-micro text-muted">
        <span className="inline-flex items-center gap-2"><Avatar id={r.by} />{p(PEOPLE[r.by].name)}</span>
        {r.note && <span className="min-w-0">{typeof r.note === 'string' ? r.note : p(r.note)}</span>}
        <span className="ms-auto flex flex-wrap items-center gap-2">
          {r.reversedBy ? <span>{t('عاكسه القيد', 'Reversed by')} <button type="button" onClick={() => setOpen(r.reversedBy!)} className="fig min-h-6 font-medium text-blue-700 underline underline-offset-4">{r.reversedBy}</button></span>
            : r.can && <Button v="secondary" s="sm" onClick={() => setTurn(r)}>{t('سجّل قيداً معاكساً', 'Record an opposite entry')}</Button>}
          {r.source.sub && <a href={href('admin', r.source.sub)} className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-2.5 text-small font-semibold text-blue-700 hover:bg-blue-100">{t('افتح المصدر', 'Open the source')}<Icon name="arrow" size={15} /></a>}
        </span>
      </div>
    </div>
  );
  const thumb = (r: Entry) => (r.media ? <Thumb media={r.media} className="h-9 w-[21px] !rounded-[4px]" /> : <ThumbIcon icon="wallet" className="h-9 w-[21px]" />);
  const mark = (r: Entry): ReactNode => (KIND[r.kind].g === 'reversal' ? <Tag className="shrink-0 whitespace-nowrap text-info-fg">{t('معاكس', 'Reversal')}</Tag> : r.reversedBy ? <Tag className="shrink-0 whitespace-nowrap text-muted">{t('عُوكس', 'Reversed')}</Tag> : null);

  return (
    <>
      <ScreenHead title={t('الدفتر المالي', 'Ledger')} lead={t('كل حركة مال بطرفيها. لا يُعدَّل قيد ولا يُحذف؛ الخطأ يُصحَّح بقيد معاكس.', 'Every movement of money with its two sides. No entry is changed or deleted; a mistake is answered by an opposite entry.')} />
      <div className="grid items-start gap-5 min-[1240px]:grid-cols-[minmax(0,376px)_minmax(0,1fr)]">
        <Statement bal={bal} credits={credits} acc={acc} onPick={(a) => { setAcc(acc === a ? null : a); setOpen(null); }} />

        <section aria-label={t('القيود', 'Entries')} className="min-w-0">
          <FilterBar label={t('نوع الحركة', 'Kind')} value={group} onChange={(v) => { setGroup(v); setOpen(null); }} options={(Object.keys(GROUP_NAME) as ('all' | Group)[]).map((k) => ({ v: k, label: p(GROUP_NAME[k]) }))} />
          <div className="my-2.5 flex flex-wrap items-center gap-2">
            <label className="block w-full sm:w-52"><span className="sr-only">{t('الحملة', 'Campaign')}</span><Select className="!h-10 !text-small" value={camp} onChange={(e) => setCamp(e.target.value)}><option value="all">{t('كل الحملات', 'All campaigns')}</option>{campaigns.map((x) => <option key={x.id} value={x.id}>{p(x.name)}</option>)}</Select></label>
            <label className="relative block w-full sm:w-52"><span className="sr-only">{t('ابحث برقم القيد أو الاسم', 'Search by entry number or name')}</span><Icon name="search" size={16} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted" /><Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('رقم القيد أو الاسم', 'Entry number or name')} className="!h-10 ps-9 !text-small" /></label>
            {acc && <button type="button" onClick={() => setAcc(null)} className="inline-flex min-h-10 items-center gap-2 rounded-control bg-blue-100 px-3 text-small font-semibold text-blue-700">{name(acc)}<Icon name="x" size={14} /><span className="sr-only">{t('أزل تصفية الحساب', 'Clear the account filter')}</span></button>}
            <p role="status" className="ms-auto text-micro text-muted">{counted(list.length, ENTRIES_N, lang)}</p>
          </div>
          <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
            {list.length === 0 ? <Empty icon="table" title={t('لا قيود هنا', 'No entries here')} body={t('غيّر التصفية أو امسحها.', 'Change the filter or clear it.')} action={<Button v="secondary" s="sm" onClick={() => { setGroup('all'); setCamp('all'); setAcc(null); setQ(''); }}>{t('امسح التصفية', 'Clear the filter')}</Button>} />
              : table ? (
                <table className="w-full table-fixed text-small leading-snug">
                  <caption className="sr-only">{t('قيود الدفتر، الأحدث أولاً. كل المبالغ محاكاة.', 'Ledger entries, newest first. Every amount is simulated.')}</caption>
                  <colgroup><col className="w-[86px]" /><col /><col className="w-[17%]" /><col className="w-[17%]" /><col className="w-[108px]" /><col className="w-[44px]" /></colgroup>
                  <thead className="border-b border-line text-micro text-muted"><tr><Th className="ps-4">{t('التاريخ', 'Date')}</Th><Th>{t('الحركة', 'Movement')}</Th><Th>{t('مدين', 'Debit')}</Th><Th>{t('دائن', 'Credit')}</Th><Th className={NUM}>{t('المبلغ', 'Amount')}</Th><Th><span className="sr-only">{t('طرفا القيد', 'Both sides')}</span></Th></tr></thead>
                  <tbody>{shown.map((r) => (
                    <Fragment key={r.id}>
                      <tr onClick={(e) => { if (!(e.target as HTMLElement).closest('a,button')) setOpen(open === r.id ? null : r.id); }} className={cx('cursor-pointer border-b border-line-soft', open === r.id ? 'bg-blue-100/50' : 'hover:bg-paper')}>
                        <td className="py-1.5 ps-4 text-micro"><span className="block whitespace-nowrap">{formatDay(r.at.slice(0, 10), lang)}</span><span className="fig font-medium text-muted">{r.id}</span></td>
                        <th scope="row" className="px-3 py-1.5 text-start font-normal"><span className="flex items-center gap-2.5">{thumb(r)}<span className="min-w-0"><span className="block truncate font-semibold">{p(KIND[r.kind])}</span><span className="flex items-center gap-2 text-micro text-muted"><span className="truncate">{party(r)}{r.camp && <> · {p(campaign(r.camp).name)}</>}</span>{mark(r)}</span></span></span></th>
                        <td className="px-3 py-1.5 text-micro">{name(r.debit[0]!.acc)}</td>
                        <td className="px-3 py-1.5 text-micro">{name(r.credit[0]!.acc)}{r.credit.length > 1 && <span className="text-muted"> {t(`+${r.credit.length - 1}`, `+${r.credit.length - 1}`)}</span>}</td>
                        <td className={cx('px-3 py-1.5', NUM)}><F v={total(r.debit)} className="text-[16px]" /></td>
                        <td className="pe-2"><button type="button" aria-expanded={open === r.id} aria-label={t(`طرفا القيد ${r.id}`, `Both sides of ${r.id}`)} onClick={() => setOpen(open === r.id ? null : r.id)} className="grid size-9 place-items-center rounded-control text-muted hover:bg-line-soft"><Icon name="down" size={16} className={cx('transition-transform', open === r.id && 'rotate-180')} /></button></td>
                      </tr>
                      {open === r.id && <tr className="border-b border-line bg-blue-100/50"><td colSpan={6} className="px-4 pt-1 pb-3.5">{sides(r)}</td></tr>}
                    </Fragment>
                  ))}</tbody>
                </table>
              ) : (
                <ul aria-label={t('القيود', 'Entries')}>{shown.map((r) => (
                  <li key={r.id} className={cx('border-b border-line-soft last:border-b-0', open === r.id && 'bg-blue-100/50')}>
                    <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-start text-small leading-snug">
                      {thumb(r)}
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p(KIND[r.kind])}</span><span className="block truncate text-micro text-muted">{formatDay(r.at.slice(0, 10), lang)} · {party(r)}</span></span>
                      <span className="grid justify-items-end gap-1"><F v={total(r.debit)} className="text-[16px]" />{mark(r) ?? <span className="fig text-micro font-medium text-muted">{r.id}</span>}</span>
                    </button>
                    {open === r.id && <div className="px-4 pb-4">{sides(r)}</div>}
                  </li>
                ))}</ul>
              )}
            {list.length > shown.length && <button type="button" onClick={() => setFull(true)} className="min-h-11 w-full border-t border-line-soft text-small font-semibold text-blue-700 hover:bg-blue-100">{t(`اعرض الأقدم (${list.length - shown.length})`, `Show older (${list.length - shown.length})`)}</button>}
          </div>
        </section>
      </div>
      {turn && <Reverse r={turn} name={name} onClose={() => setTurn(null)} onSave={(why) => reverse(turn, why)} />}
    </>
  );
}

/** Where every riyal is now. One debit, nine credits, one total. Picking an account filters the entries. */
function Statement({ bal, credits, acc, onPick }: { bal: Record<Account, number>; credits: number; acc: Account | null; onPick: (a: Account) => void }) {
  const { t, p } = useApp();
  const row = (a: Account, side: 'd' | 'c', v: number) => (
    <tr key={a} className={cx('text-small', acc === a ? 'bg-blue-100' : 'hover:bg-paper')}>
      <th scope="row" className="p-0 text-start font-normal"><button type="button" aria-pressed={acc === a} onClick={() => onPick(a)} className="flex min-h-8 w-full items-center rounded-[6px] py-1 ps-4 text-start leading-snug max-md:min-h-11">{p(ACC[a])}</button></th>
      <td className={cx('px-2', NUM)}>{side === 'd' && <F v={v} className="text-[15px]" />}</td>
      <td className={cx('ps-2 pe-4', NUM)}>{side === 'c' && <F v={v} className="text-[15px]" />}</td>
    </tr>
  );
  return (
    <section aria-labelledby="st-title" className="overflow-hidden rounded-card bg-surface ring-1 ring-line min-[1240px]:sticky min-[1240px]:top-[calc(var(--bar)+20px)]">
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-3"><h2 id="st-title" className="d-4 flex items-center gap-2">{t('الأرصدة الآن', 'Balances now')}<Tag className="font-sans text-muted">{t('محاكاة', 'Simulated')}</Tag></h2><Badge tone="ok">{t('متوازن', 'Balanced')}</Badge></header>
      <div role="img" aria-label={GROUPS.map((g) => `${p(g.title)}: ${formatAmount(g.acc.reduce((s, a) => s + bal[a], 0))}`).join(t('، ', ', '))} className="mx-4 mb-2 flex h-2 gap-0.5 overflow-hidden rounded-full">
        {GROUPS.map((g) => <span key={g.id} className={cx('h-full', g.color)} style={{ width: `${(g.acc.reduce((s, a) => s + bal[a], 0) / credits) * 100}%` }} />)}
      </div>
      <table className="w-full leading-snug">
        <caption className="sr-only">{t('أرصدة الحسابات بالريال، محاكاة', 'Account balances in SAR, simulated')}</caption>
        <thead className="text-micro text-muted"><tr><Th className="ps-4">{t('الحساب', 'Account')}</Th><Th className={cx('!px-2', NUM)}>{t('مدين', 'Debit')}</Th><Th className={cx('!ps-2 !pe-4', NUM)}>{t('دائن', 'Credit')}</Th></tr></thead>
        <tbody className="border-t border-line-soft">{row('external', 'd', -bal.external)}</tbody>
        {GROUPS.map((g) => (
          <tbody key={g.id} className="border-t border-line-soft">
            <tr><th scope="colgroup" colSpan={2} className="pt-2 ps-4 text-start text-micro font-semibold text-muted"><span className="inline-flex items-center gap-2"><span aria-hidden="true" className={cx('size-2 rounded-[2px]', g.color)} />{p(g.title)}</span></th><td className={cx('pt-2 ps-2 pe-4 text-muted', NUM)}><F v={g.acc.reduce((s, a) => s + bal[a], 0)} className="text-micro font-medium" /></td></tr>
            {g.acc.map((a) => row(a, 'c', bal[a]))}
          </tbody>
        ))}
        <tfoot className="border-t-2 border-ink"><tr><th scope="row" className="py-2.5 ps-4 text-start text-small font-semibold">{t('المجموع', 'Total')}</th><td className={cx('px-2', NUM)}><F v={-bal.external} className="text-[15px]" /></td><td className={cx('ps-2 pe-4', NUM)}><F v={credits} className="text-[15px]" /></td></tr></tfoot>
      </table>
      <p className="border-t border-line-soft px-4 py-2.5 text-micro text-muted">{t('آخر مطابقة', 'Last reconciled')} <When at="2026-12-24T14:00" />{t('، وتتكرر كل ساعة. العمولة 10% والضريبة على العمولة مثال، ولم تُعتمد أي نسبة.', ', repeated every hour. The 10% fee, and tax on the fee, are examples; no rate is approved.')}</p>
    </section>
  );
}

function Reverse({ r, name, onClose, onSave }: { r: Entry; name: (a: Account) => string; onClose: () => void; onSave: (why: string) => void }) {
  const { t, p } = useApp();
  const [why, setWhy] = useState('');
  const [tried, setTried] = useState(false);
  const bad = why.trim().length < 5;
  const line = (label: string, from: Line[], to: Line[], strong = false) => <div className={cx('flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5', strong && 'font-semibold')}><span className="text-micro text-muted">{label}</span><span className="inline-flex items-center gap-2 text-small">{name(from[0]!.acc)}<Icon name="arrow" size={14} className="text-muted" />{name(to[0]!.acc)}</span><F v={total(from)} className="text-[16px]" /></div>;
  return (
    <Dialog open onClose={onClose} title={t('قيد معاكس', 'Opposite entry')} footer={<><Button v="secondary" onClick={onClose}>{t('إلغاء', 'Cancel')}</Button><Button onClick={() => { setTried(true); if (!bad) onSave(why.trim()); }}>{t('سجّل القيد المعاكس', 'Record the opposite entry')}</Button></>}>
      <div className="grid gap-4">
        <p className="text-small text-muted">{p(KIND[r.kind])}<span className="fig ms-2 font-medium">{r.id}</span></p>
        <div className="divide-y divide-line-soft border-y border-line-soft">{line(t('القيد الأصلي، يبقى', 'The original, which stays'), r.debit, r.credit)}{line(t('القيد المعاكس', 'The opposite entry'), r.credit, r.debit, true)}</div>
        <Field label={t('السبب', 'Reason')} hint={t('يُحفظ مع القيد ولا يُعدَّل بعده.', 'Kept with the entry and cannot be changed afterwards.')} error={tried && bad ? t('اكتب سبب القيد المعاكس.', 'Write why it is reversed.') : undefined}>{(ids) => <Textarea {...ids} data-autofocus value={why} onChange={(e) => setWhy(e.target.value)} />}</Field>
      </div>
    </Dialog>
  );
}
