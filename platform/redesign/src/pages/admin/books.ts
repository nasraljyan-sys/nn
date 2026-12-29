/**
 * The ledger as this visit finds it (BR-6): opening balances, derived from the campaigns, the
 * clippers and the requests, and the latest entries. store.ts adds what is decided here.
 */
import { campaign, clip, clipReward, DUHA_REFUNDABLE, type MediaKey, type Pair } from '@/data/demo';
import { rewardFor } from '@/data/rules';
import { allCampaigns, clippers, heldFor, reviewClips, SETTLED_AT, unfunded } from './nav';
import { iso, REQUESTS, requestAmount, type PersonId } from './records';

export type Account = 'external' | 'client_funding' | 'campaign_budget' | 'campaign_reserved' | 'client_refundable' | 'clipper_pending' | 'clipper_available' | 'clipper_withdrawing' | 'payout_clearing' | 'agency_fees' | 'vat_payable';
export const CLIENT_ACCOUNTS: Account[] = ['client_funding', 'campaign_budget', 'campaign_reserved', 'client_refundable'];

/* Demo only: neither the agency's fee nor the tax base has been decided. */
const FEE = 0.1, VAT = 0.15;
const feeOf = (budget: number) => Math.floor(budget * FEE);
const vatOf = (budget: number) => Math.floor(feeOf(budget) * VAT);
/** Rewards still inside the hold time. */
const PENDING = 231000;
/** Masar Trips paid this and has not assigned it to a campaign. */
const UNASSIGNED = 300000;
export const BASE: Record<Account, number> = (() => {
  const paidFor = allCampaigns.filter((x) => !unfunded(x));
  const sum = (f: (x: (typeof paidFor)[number]) => number) => paidFor.reduce((s, x) => s + f(x), 0);
  const people = (f: (x: (typeof clippers)[number]) => number) => clippers.reduce((s, x) => s + f(x), 0);
  const b = {
    client_funding: UNASSIGNED,
    campaign_budget: sum((x) => (x.status === 'settled' ? 0 : x.budget - x.spent - x.reserved)),
    campaign_reserved: sum((x) => x.reserved),
    client_refundable: DUHA_REFUNDABLE,
    clipper_pending: PENDING,
    clipper_available: people((x) => x.due) - PENDING,
    clipper_withdrawing: people((x) => x.withdrawing),
    payout_clearing: people((x) => x.paid),
    agency_fees: sum((x) => feeOf(x.budget)),
    vat_payable: sum((x) => vatOf(x.budget)),
  };
  if (import.meta.env.DEV && sum((x) => x.spent) !== people((x) => x.earned)) console.error('Campaign spending and clippers’ rewards do not match.');
  return { external: -Object.values(b).reduce((s, v) => s + v, 0), ...b };
})();

/* ── Entries. One transaction, two sides that are always equal. ─────────────────────────── */
export type Kind = 'funding_recorded' | 'funding_voided' | 'campaign_funded' | 'campaign_settled' | 'reward_reserved' | 'reserve_released' | 'reward_accrued' | 'reward_released' | 'reward_reversed' | 'withdrawal_requested' | 'withdrawal_paid' | 'withdrawal_rejected' | 'manual_adjustment';
export interface Line { acc: Account; amount: number }
export interface Entry {
  id: string; at: string; kind: Kind; by: PersonId; camp?: string; party: string | Pair; media?: MediaKey; debit: Line[]; credit: Line[];
  source: { label: Pair; sub?: string }; note?: Pair | string; reverses?: string; reversedBy?: string;
  /** An opposite entry can still be recorded for it. */
  can?: boolean;
  /** Added in this visit, so the balances move with it. */
  fresh?: boolean;
}
export const one = (acc: Account, amount: number): Line[] => [{ acc, amount }];
export const viewsNote = (from: number, to: number): Pair => ({ ar: `من ${from.toLocaleString('en-US')} إلى ${to.toLocaleString('en-US')} مشاهدة`, en: `From ${from.toLocaleString('en-US')} to ${to.toLocaleString('en-US')} views` });
export const READING_SOURCE = { label: { ar: 'قراءة معتمدة', en: 'Approved reading' } };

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
/** The first reading turns what was held into a reward; a later one takes its difference from the budget (BR-6.5). */
const reading = (no: string, id: string, at: string, from = 0, held = false): Entry => {
  const x = clip(id), c = campaign(x.campaign);
  const a = rewardFor(x.views, c).total - (from ? rewardFor(from, c).total : 0);
  return { id: no, at, kind: 'reward_accrued', by: 'system', camp: c.id, party: x.handle, media: x.media, debit: one(from ? 'campaign_budget' : 'campaign_reserved', a), credit: one('clipper_pending', a), source: READING_SOURCE, note: viewsNote(from, x.views), can: held };
};
const reserve = (no: string, id: string, at: string): Entry => {
  const x = reviewClips.find((y) => y.id === id)!, a = heldFor(x).total;
  return { id: no, at, kind: 'reward_reserved', by: 'system', camp: x.campaign, party: x.handle, media: x.media, debit: one('campaign_budget', a), credit: one('campaign_reserved', a), source: { label: { ar: 'مقطع قيد المراجعة', en: 'Clip under review' }, sub: 'review' } };
};
const release = (no: string, id: string, at: string): Entry => {
  const x = clip(id), a = clipReward(x).total;
  return { id: no, at, kind: 'reward_released', by: 'system', camp: x.campaign, party: x.handle, media: x.media, debit: one('clipper_pending', a), credit: one('clipper_available', a), source: { label: { ar: 'انتهت مدة الحجز', en: 'Hold time ended' } }, note: { ar: 'بعد 3 أيام من اعتماد القراءة', en: '3 days after the reading was approved' } };
};
const orbit = campaign('orbit'), dunes = campaign('dunes'), khobar = allCampaigns.find((x) => x.id === 'khobar')!;
const due = (b: number) => b + feeOf(b) + vatOf(b);
export const ENTRIES: Entry[] = ([
  reserve('L-2054', 'c18', '2026-12-24T11:32'), reading('L-2053', 'c12', '2026-12-24T11:30', 0, true), reserve('L-2052', 'c23', '2026-12-24T09:30'), wd('W-118', 'L-2051', 'ask'), reserve('L-2050', 'c14', '2026-12-24T07:32'), reserve('L-2049', 'r03', '2026-12-24T02:30'),
  wd('W-117', 'L-2048', 'ask'), release('L-2047', 'c21', '2026-12-23T19:25'), reading('L-2046', 'c01', '2026-12-23T18:00', 160000, true),
  { id: 'L-2045', at: '2026-12-23T17:48', kind: 'funding_voided', by: 'hind', party: dunes.client, media: dunes.media, debit: one('client_funding', UNASSIGNED), credit: one('external', UNASSIGNED), source: { label: { ar: `يعاكس ${iso('L-2036')}`, en: 'Reverses L-2036' } }, note: { ar: 'سُجّلت الدفعة نفسها مرتين.', en: 'The same payment was recorded twice.' }, reverses: 'L-2036' },
  wd('W-113', 'L-2044', 'paid'), reserve('L-2042', 'c13', '2026-12-23T12:30'), wd('W-115', 'L-2041', 'ask'), reserve('L-2040', 'r01', '2026-12-23T10:30'), release('L-2039', 'c08', '2026-12-23T09:00'), reserve('L-2038', 'c20', '2026-12-23T07:40'),
  wd('W-116', 'L-2037', 'ask'),
  { id: 'L-2036', at: '2026-12-22T11:26', kind: 'funding_recorded', by: 'hind', party: dunes.client, media: dunes.media, debit: one('external', UNASSIGNED), credit: one('client_funding', UNASSIGNED), source: { label: { ar: 'دفعة العميل', en: 'Client payment' }, sub: 'clients' }, reversedBy: 'L-2045' },
  { id: 'L-2035', at: '2026-12-22T11:20', kind: 'funding_recorded', by: 'hind', party: dunes.client, media: dunes.media, debit: one('external', UNASSIGNED), credit: one('client_funding', UNASSIGNED), source: { label: { ar: 'دفعة العميل', en: 'Client payment' }, sub: 'clients' }, can: true },
  wd('W-111', 'L-2031', 'paid'), reading('L-2029', 'c21', '2026-12-20T19:25'), wd('W-110', 'L-2028', 'no'), reading('L-2026', 'c19', '2026-12-19T16:05'), wd('W-109', 'L-2024', 'paid'), wd('W-108', 'L-2021', 'paid'), wd('W-106', 'L-2014', 'paid'),
  { id: 'L-2011', at: '2026-12-15T09:15', kind: 'campaign_funded', by: 'hind', camp: 'orbit', party: orbit.client, media: orbit.media, debit: one('client_funding', due(orbit.budget)), credit: [{ acc: 'campaign_budget', amount: orbit.budget }, { acc: 'agency_fees', amount: feeOf(orbit.budget) }, { acc: 'vat_payable', amount: vatOf(orbit.budget) }], source: { label: { ar: 'شروط الحملة', en: 'Campaign terms' }, sub: 'campaigns' } },
  { id: 'L-2010', at: '2026-12-15T09:08', kind: 'funding_recorded', by: 'hind', camp: 'orbit', party: orbit.client, media: orbit.media, debit: one('external', due(orbit.budget)), credit: one('client_funding', due(orbit.budget)), source: { label: { ar: 'دفعة العميل', en: 'Client payment' }, sub: 'clients' } },
  wd('W-101', 'L-1996', 'no'),
  { id: 'L-1874', at: `${SETTLED_AT.khobar}T10:20`, kind: 'campaign_settled', by: 'hind', camp: 'khobar', party: khobar.client, media: khobar.media, debit: one('campaign_budget', DUHA_REFUNDABLE), credit: one('client_refundable', DUHA_REFUNDABLE), source: { label: { ar: 'تسوية الحملة', en: 'Campaign settlement' }, sub: 'campaigns' }, note: { ar: 'المتبقي بعد التسوية يعود إلى العميل.', en: 'What is left after settlement goes back to the client.' } },
] satisfies Entry[]).sort((a, b) => b.at.localeCompare(a.at));
export const NEXT_ENTRY = 2055;
