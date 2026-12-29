/**
 * Everything decided in this visit, in one place. Kept in memory only: it survives moving between
 * sections, and a reload starts clean.
 * A decision goes through decide(), which writes the audit row (home's activity list is read from
 * the same rows), the ledger entries and the new state together. Counts, balances, campaign
 * figures and clippers' balances are then derived from that state, never kept beside it.
 */
import { useSyncExternalStore } from 'react';
import { campaign, type Campaign, type CampaignStatus, type MediaKey, type Pair } from '@/data/demo';
import { formatCount, rewardFor } from '@/data/rules';
import { BASE, ENTRIES, NEXT_ENTRY, one, READING_SOURCE, viewsNote, type Account, type Entry } from './books';
import { allCampaigns, applicants, clippers, findCampaign, heldFor, QUEUE_TYPES, requestItem, waiting, type AdminClipper, type ClipperStatus, type QueueItem, type QueueType, type ReviewClip } from './nav';
import { clipTarget, isOpen, iso, ME, NOW, PEOPLE, REQUESTS, requestAmount, requestTarget, type PersonId, type Request } from './records';

/* ── The audit log ───────────────────────────────────────────────────────── */
export type AuditKind = 'clip' | 'reading' | 'flag' | 'withdrawal' | 'ledger' | 'campaign' | 'appeal' | 'setting' | 'content' | 'people' | 'team' | 'support';
export interface AuditRow {
  id: string; at: string; who: PersonId; kind: AuditKind; what: Pair; target?: Pair; media?: MediaKey; before?: Pair | string; after?: Pair | string; reason?: Pair | string;
  /** The same event as one sentence, for «آخر النشاط». */
  line?: Pair;
  confirmed?: boolean; fresh?: boolean;
}
const WAITS: Pair = { ar: 'بانتظار الاعتماد', en: 'Waiting for approval' }, TO_PAY: Pair = { ar: 'بانتظار الدفع', en: 'Waiting for payment' }, PAID: Pair = { ar: 'مدفوع (محاكاة)', en: 'Paid (simulated)' };
const REVIEWING: Pair = { ar: 'قيد المراجعة', en: 'Under review' }, REJECTED: Pair = { ar: 'مرفوض', en: 'Rejected' }, ACCEPTED: Pair = { ar: 'مقبول', en: 'Accepted' }, TO_FIX: Pair = { ar: 'بحاجة لتعديل', en: 'Needs an edit' };
const SETTING: Pair = { ar: 'تغيّر إعداد', en: 'Setting changed' };
const AUDIT: AuditRow[] = [
  { id: 'A-3118', at: '2026-12-24T12:41', who: 'abdullah', kind: 'withdrawal', what: { ar: 'اعتُمد طلب سحب', en: 'Withdrawal approved' }, target: requestTarget('W-115', '@layan.demo'), before: WAITS, after: TO_PAY, confirmed: true, line: { ar: `اعتمدتَ سحب ${iso('@layan.demo')}`, en: 'You approved @layan.demo’s withdrawal' } },
  { id: 'A-3117', at: '2026-12-24T11:30', who: 'system', kind: 'reading', what: { ar: 'اعتُمدت قراءة من المنصة', en: 'Platform reading approved' }, target: clipTarget('p12', '@rayan.demo'), media: 'p12', before: '0', after: '29,000', line: { ar: `اعتُمدت تلقائياً قراءة مقطع ${iso('@rayan.demo')}`, en: 'A reading for @rayan.demo was approved automatically' } },
  { id: 'A-3115', at: '2026-12-24T09:12', who: 'hind', kind: 'withdrawal', what: { ar: 'اعتُمد طلب سحب', en: 'Withdrawal approved' }, target: requestTarget('W-118', '@noura.demo'), before: WAITS, after: TO_PAY, confirmed: true, line: { ar: `اعتمدت هند سحب ${iso('@noura.demo')}`, en: 'Hind approved @noura.demo’s withdrawal' } },
  { id: 'A-3112', at: '2026-12-23T17:48', who: 'hind', kind: 'ledger', what: { ar: 'أُلغيت دفعة سُجّلت بالخطأ', en: 'Mistaken payment voided' }, target: { ar: `مسار للرحلات · ${iso('L-2036')}`, en: 'Masar Trips · L-2036' }, before: '6,000.00', after: '3,000.00', reason: { ar: 'سُجّلت الدفعة نفسها مرتين.', en: 'The same payment was recorded twice.' }, confirmed: true, line: { ar: 'ألغت هند دفعة سُجّلت مرتين', en: 'Hind voided a payment recorded twice' } },
  { id: 'A-3110', at: '2026-12-23T15:20', who: 'abdullah', kind: 'withdrawal', what: { ar: 'سُجّل دفع سحب', en: 'Withdrawal payment recorded' }, target: requestTarget('W-113', '@majed.demo'), before: TO_PAY, after: PAID, confirmed: true, line: { ar: `سجّلتَ دفع سحب ${iso('@majed.demo')}`, en: 'You recorded @majed.demo’s payment' } },
  { id: 'A-3109', at: '2026-12-23T14:00', who: 'sara', kind: 'clip', what: { ar: 'طُلب تعديل المقطع', en: 'Clip sent back for an edit' }, target: clipTarget('p02', '@rayan.demo'), media: 'p02', before: REVIEWING, after: TO_FIX, reason: { ar: `${iso('F1')} · أضف وسم البودكاست في الوصف ثم أعد التسليم.`, en: 'F1 · Add the podcast tag to the caption, then resubmit.' }, line: { ar: `طلبت سارة تعديل مقطع ${iso('@rayan.demo')}`, en: 'Sara asked for an edit from @rayan.demo' } },
  { id: 'A-3108', at: '2026-12-23T13:02', who: 'system', kind: 'campaign', what: { ar: 'نُبّه مدير الحملة: صُرف 78% من الميزانية', en: 'Campaign manager told: 78% of the budget spent' }, target: campaign('corner').name, media: 'burger', line: { ar: 'صُرف 78% من ميزانية افتتاح فرع الدمام', en: 'Dammam branch opening reached 78% spent' } },
  { id: 'A-3104', at: '2026-12-22T18:10', who: 'abdullah', kind: 'setting', what: SETTING, target: { ar: 'مهلة تعديل المقطع', en: 'Time to fix a clip' }, before: '48', after: '72', reason: { ar: 'يومان لا يكفيان من يسلّم نهاية الأسبوع.', en: 'Two days are not enough for weekend submissions.' }, confirmed: true },
  { id: 'A-3099', at: '2026-12-22T10:02', who: 'abdullah', kind: 'setting', what: SETTING, target: { ar: 'أدنى مبلغ للسحب', en: 'Least amount to withdraw' }, before: '100.00', after: '50.00', reason: { ar: 'أغلب المكافآت الأولى دون المئة.', en: 'Most first rewards are below one hundred.' }, confirmed: true },
  { id: 'A-3090', at: '2026-12-21T11:18', who: 'faisal', kind: 'team', what: { ar: 'أُرسلت دعوة', en: 'Invitation sent' }, target: { ar: 'عضو جديد لعميل ركن التقنية', en: 'New member for Tech Corner' } },
  { id: 'A-3086', at: '2026-12-20T19:25', who: 'faisal', kind: 'appeal', what: { ar: 'قُبل الاعتراض', en: 'Appeal accepted' }, target: clipTarget('desert', '@majed.demo'), media: 'desert', before: REJECTED, after: ACCEPTED, reason: { ar: 'موقع الرحلة مذكور في الوصف من أول نشر.', en: 'The location was in the caption from the first post.' } },
  { id: 'A-3085', at: '2026-12-20T18:15', who: 'sara', kind: 'clip', what: { ar: 'رُفض المقطع', en: 'Clip rejected' }, target: clipTarget('phone', '@rayan.demo'), media: 'phone', before: REVIEWING, after: REJECTED, reason: { ar: `${iso('R3')} · الصورة مهزوزة، والجهاز خارج الإطار في أول 4 ثوانٍ.`, en: 'R3 · The picture shakes, and the handset is out of frame for the first 4 seconds.' } },
  { id: 'A-3084', at: '2026-12-20T16:34', who: 'sara', kind: 'clip', what: { ar: 'رُفض المقطع', en: 'Clip rejected' }, target: clipTarget('p06', '@sami.demo'), media: 'p06', before: REVIEWING, after: REJECTED, reason: { ar: `${iso('R2')} · القصّ حذف جواب الضيف، فصار المعنى عكس ما قاله.`, en: 'R2 · The cut drops the guest’s answer, so it now says the opposite.' } },
  { id: 'A-3049', at: '2026-12-15T10:00', who: 'faisal', kind: 'campaign', what: { ar: 'فُتحت الحملة', en: 'Campaign opened' }, target: campaign('orbit').name, media: 'phone', before: { ar: 'معتمدة', en: 'Approved' }, after: { ar: 'نشطة', en: 'Active' } },
  { id: 'A-2871', at: '2026-11-14T10:08', who: 'abdullah', kind: 'setting', what: SETTING, target: { ar: 'إقفال التسليم عند صرف', en: 'Submissions close at' }, before: '95', after: '90', reason: { ar: 'ليبقى ما يكفي المقاطع التي سُلّمت قبل الإقفال.', en: 'So enough is left for clips submitted before closing.' }, confirmed: true },
  { id: 'A-2870', at: '2026-11-14T10:05', who: 'abdullah', kind: 'setting', what: SETTING, target: { ar: 'مدة حجز المكافأة', en: 'Reward hold' }, before: '5', after: '3', reason: { ar: 'ليصل الرصيد إلى الكليبر أسرع.', en: 'So clippers reach their balance sooner.' }, confirmed: true },
];

/* ── State ───────────────────────────────────────────────────────────────── */
export type Verdict = 'accept' | 'edit' | 'reject';
export interface Terms { rate: number; clipCap: number; minViews: number }
export interface Ruling { state: 'upheld' | 'overturned'; by: PersonId; at: string; note: string }
/** What a decision adds to a campaign's and a clipper's approved figures. */
interface Gain { camp: string; handle: string; views: number; accepted?: number; rejected?: number }
interface State {
  /** Queue items that were answered. Withdrawals are not here: they follow their own rows. */
  done: ReadonlySet<string>;
  assigned: Record<string, string>;
  hotkeys: boolean;
  requests: Request[];
  /** Clips decided in this visit, newest first. */
  verdicts: { id: string; v: Verdict }[];
  rulings: Record<string, Ruling>;
  confirmedFlags: string[];
  campaigns: Record<string, { status?: CampaignStatus; terms?: Terms }>;
  people: Record<string, ClipperStatus | 'refused'>;
  suspendedClients: string[];
  settings: Record<string, { value: string; by: PersonId; on: string }>;
  gains: Gain[];
  entries: Entry[];
  audit: AuditRow[];
}
/** `approved`: its terms are set, and it opens once the client funds it (BR-2.3, 2.4). */
export type LiveCampaign = Campaign & { approved: boolean };
export interface World extends State {
  open: QueueItem[];
  counts: Record<QueueType, number>;
  isDone: (id: string) => boolean;
  balances: Record<Account, number>;
  liveCampaigns: LiveCampaign[];
  /** Applicants first, then the clippers. Whoever was refused is gone. */
  livePeople: AdminClipper[];
}

function derive(s: State): World {
  const fresh = s.entries.filter((x) => x.fresh);
  const moved = (acc: Account, list: Entry[]) => list.reduce((sum, x) => sum + x.credit.reduce((a, l) => a + (l.acc === acc ? l.amount : 0), 0) - x.debit.reduce((a, l) => a + (l.acc === acc ? l.amount : 0), 0), 0);
  const balances = Object.fromEntries((Object.keys(BASE) as Account[]).map((k) => [k, BASE[k] + moved(k, fresh)])) as Record<Account, number>;
  const open = [...waiting.filter((x) => !s.done.has(x.id)), ...s.requests.filter(isOpen).map(requestItem)];
  const counts = Object.fromEntries(QUEUE_TYPES.map((k) => [k, open.filter((x) => x.type === k).length])) as Record<QueueType, number>;
  const liveCampaigns = allCampaigns.map((x): LiveCampaign => {
    const own = s.campaigns[x.id], mine = fresh.filter((e) => e.camp === x.id), gains = s.gains.filter((g) => g.camp === x.id);
    const held = moved('campaign_reserved', mine);
    return {
      ...x, ...own?.terms, status: own?.status ?? x.status, approved: !!own?.terms,
      reserved: x.reserved + held, spent: x.spent - held - moved('campaign_budget', mine),
      views: x.views + gains.reduce((a, g) => a + g.views, 0), accepted: x.accepted + gains.reduce((a, g) => a + (g.accepted ?? 0), 0),
    };
  });
  const livePeople = [...applicants, ...clippers].filter((x) => s.people[x.handle] !== 'refused').map((x): AdminClipper => {
    const mine = fresh.filter((e) => e.party === x.handle), gains = s.gains.filter((g) => g.handle === x.handle);
    const due = x.due + moved('clipper_pending', mine) + moved('clipper_available', mine), withdrawing = x.withdrawing + moved('clipper_withdrawing', mine), paid = x.paid + moved('payout_clearing', mine);
    const work = x.work.map((w) => ({ ...w }));
    for (const g of gains) {
      const same = work.find((w) => w.campaign === g.camp);
      if (g.accepted || !same) work.push({ campaign: g.camp, views: g.views }); else same.views += g.views;
    }
    return {
      ...x, status: (s.people[x.handle] as ClipperStatus | undefined) ?? x.status, due, withdrawing, paid, earned: due + withdrawing + paid, work,
      views: x.views + gains.reduce((a, g) => a + g.views, 0), accepted: x.accepted + gains.reduce((a, g) => a + (g.accepted ?? 0), 0), rejected: x.rejected + gains.reduce((a, g) => a + (g.rejected ?? 0), 0),
    };
  });
  return { ...s, open, counts, isDone: (id) => s.done.has(id), balances, liveCampaigns, livePeople };
}

let world = derive({
  done: new Set(), assigned: {}, hotkeys: true, requests: REQUESTS, verdicts: [], rulings: {}, confirmedFlags: [], campaigns: {}, people: {}, suspendedClients: [], settings: {}, gains: [], entries: ENTRIES, audit: AUDIT,
});
const subs = new Set<() => void>();
const set = (patch: Partial<State>) => { world = derive({ ...world, ...patch }); subs.forEach((f) => f()); };
export const useAdmin = (): World => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => world);

export const setHotkeys = (hotkeys: boolean) => set({ hotkeys });
/** Changes who follows an item, never a decision. */
export const assign = (ids: string[], person: string) => set({ assigned: { ...world.assigned, ...Object.fromEntries(ids.map((id) => [id, person])) } });

/* ── The one way a decision is written ───────────────────────────────────── */
let nextRow = 3119, nextEntry = NEXT_ENTRY;
export interface Row extends Omit<AuditRow, 'id' | 'at' | 'who' | 'fresh' | 'line'> { who?: PersonId; line: Pair }
type Draft = Omit<Entry, 'id' | 'at' | 'fresh'>;
export function decide(row: Row, change: { done?: string[]; entries?: Draft[]; gain?: Gain; patch?: Partial<State> } = {}) {
  const added = (change.entries ?? []).filter((x) => x.debit.some((l) => l.amount > 0)).map((x): Entry => ({ ...x, id: `L-${nextEntry++}`, at: NOW, fresh: true }));
  set({
    ...change.patch,
    ...(change.done && { done: new Set([...world.done, ...change.done]) }),
    ...(change.gain && { gains: [...world.gains, change.gain] }),
    entries: [...added, ...(change.patch?.entries ?? world.entries)],
    audit: [{ who: ME, ...row, id: `A-${nextRow++}`, at: NOW, fresh: true }, ...world.audit],
  });
  return added;
}

/* ── Clips and readings ──────────────────────────────────────────────────── */
const accrued = (camp: string, handle: string, media: MediaKey, from: Account, amount: number, note: Pair): Draft =>
  ({ kind: 'reward_accrued', by: ME, camp, party: handle, media, debit: one(from, amount), credit: one('clipper_pending', amount), source: READING_SOURCE, note, can: true });
export function decideClip(x: ReviewClip, v: Verdict, reason?: string) {
  const held = heldFor(x).total, who = iso(x.handle);
  const says = { accept: ['قُبل المقطع', 'Clip accepted', 'قبلتَ مقطع', 'You accepted a clip by'], edit: ['طُلب تعديل المقطع', 'Clip sent back for an edit', 'طلبتَ تعديل مقطع', 'You asked for an edit from'], reject: ['رُفض المقطع', 'Clip rejected', 'رفضتَ مقطع', 'You rejected a clip by'] }[v] as [string, string, string, string];
  decide({ kind: 'clip', what: { ar: says[0], en: says[1] }, line: { ar: `${says[2]} ${who}`, en: `${says[3]} ${x.handle}` }, target: clipTarget(x.media, x.handle), media: x.media, before: REVIEWING, after: { accept: ACCEPTED, edit: TO_FIX, reject: REJECTED }[v], ...(reason ? { reason } : {}) }, {
    done: [x.id], patch: { verdicts: [{ id: x.id, v }, ...world.verdicts] },
    // What was held becomes a reward, or goes back to the budget (BR-5.4).
    ...(v === 'accept'
      ? { gain: { camp: x.campaign, handle: x.handle, views: x.reading, accepted: 1 }, entries: [accrued(x.campaign, x.handle, x.media, 'campaign_reserved', held, viewsNote(0, x.reading))] }
      : { ...(v === 'reject' && { gain: { camp: x.campaign, handle: x.handle, views: 0, rejected: 1 } }), entries: [{ kind: 'reserve_released', by: ME, camp: x.campaign, party: x.handle, media: x.media, debit: one('campaign_reserved', held), credit: one('campaign_budget', held), source: { label: { ar: 'قرار المراجعة', en: 'Review decision' }, sub: 'review' } }] }),
  });
}
/** Halalas a new reading adds, on the difference only (BR-5.1). */
export const readingAdds = (x: QueueItem) => { const c = findCampaign(x.camp!), r = x.reading!; return rewardFor(r.next, c).total - rewardFor(r.now, c).total; };
export function approveReading(x: QueueItem, by: PersonId = ME) {
  const r = x.reading!, handle = x.who as string, auto = by === 'system';
  decide({
    who: by, kind: 'reading', what: auto ? { ar: 'اعتُمدت قراءة من المنصة', en: 'Platform reading approved' } : { ar: 'اعتُمدت قراءة يدوية', en: 'Hand-entered reading approved' }, target: clipTarget(x.media!, handle), media: x.media, before: formatCount(r.now), after: formatCount(r.next),
    line: auto ? { ar: `اعتُمدت تلقائياً قراءة مقطع ${iso(handle)}`, en: `A reading for ${handle} was approved automatically` } : { ar: `اعتمدتَ قراءة مقطع ${iso(handle)}`, en: `You approved a reading for ${handle}` },
  }, { done: [x.id], gain: { camp: x.camp!, handle, views: r.next - r.now }, entries: [{ ...accrued(x.camp!, handle, x.media!, 'campaign_budget', readingAdds(x), viewsNote(r.now, r.next)), by }] });
}
export function settleFlag(x: QueueItem, violation: boolean, note: string) {
  const held = world.open.find((y) => y.reading?.heldBy === x.id), who = iso(x.who as string);
  decide({ kind: 'flag', what: violation ? { ar: 'أُكّدت مخالفة', en: 'Violation confirmed' } : { ar: 'أُغلق بلاغ بلا مخالفة', en: 'Flag closed, no violation' }, target: clipTarget(x.media!, x.who as string), media: x.media, before: { ar: 'مفتوح', en: 'Open' }, after: violation ? { ar: 'مخالفة مؤكّدة', en: 'Violation' } : { ar: 'مغلق', en: 'Closed' }, reason: note, line: violation ? { ar: `أكّدتَ مخالفة ${who}`, en: `You confirmed a violation by ${x.who as string}` } : { ar: `أغلقتَ بلاغ ${who} بلا مخالفة`, en: `You closed the flag on ${x.who as string}` } }, {
    done: violation && held ? [x.id, held.id] : [x.id], ...(violation && { patch: { confirmedFlags: [...world.confirmedFlags, x.id] } }),
  });
  if (held && !violation) approveReading(held, 'system'); // nothing holds the platform's reading any more (BR-4.3)
}
/** An open request waits while a flag on the same clipper is open, and is not paid once a violation is confirmed. */
export const flagOn = (w: World, r: Request): 'open' | 'confirmed' | null => {
  if (!isOpen(r)) return null;
  const mine = waiting.filter((x) => x.type === 'flags' && x.who === r.handle);
  return mine.some((x) => !w.done.has(x.id)) ? 'open' : mine.some((x) => w.confirmedFlags.includes(x.id)) ? 'confirmed' : null;
};
export function ruleAppeal(x: { id: string; media: MediaKey; campaign: string; handle: string; readings: number[] }, state: Ruling['state'], note: string) {
  const won = state === 'overturned', views = x.readings[x.readings.length - 1]!, c = findCampaign(x.campaign);
  decide({ kind: 'appeal', what: won ? { ar: 'قُبل الاعتراض', en: 'Appeal accepted' } : { ar: 'رُدّ الاعتراض', en: 'Appeal turned down' }, target: clipTarget(x.media, x.handle), media: x.media, before: REJECTED, after: won ? ACCEPTED : REJECTED, reason: note, line: won ? { ar: `قبلتَ اعتراض ${iso(x.handle)}`, en: `You accepted ${x.handle}’s appeal` } : { ar: `رددتَ اعتراض ${iso(x.handle)}`, en: `You turned down ${x.handle}’s appeal` } }, {
    done: [x.id], patch: { rulings: { ...world.rulings, [x.id]: { state, by: ME, at: NOW, note } } },
    ...(won && { gain: { camp: c.id, handle: x.handle, views, accepted: 1, rejected: -1 }, entries: [accrued(c.id, x.handle, x.media, 'campaign_budget', rewardFor(views, c).total, viewsNote(0, views))] }),
  });
}

/* ── Withdrawals ─────────────────────────────────────────────────────────── */
const patched = (id: string, v: Partial<Request>) => world.requests.map((r) => (r.id === id ? { ...r, ...v } : r));
/** The owner sees his own actions as «أنت»; the others by name. */
const did = (me: PersonId, mine: Pair, hers: Pair, handle: string): Pair => (me === ME ? { ar: `${mine.ar} ${iso(handle)}`, en: `${mine.en} ${handle}` } : { ar: `${hers.ar} ${iso(handle)}`, en: `${PEOPLE[me].name.en} ${hers.en} ${handle}` });
export function approveRequest(r: Request, me: PersonId) {
  decide({ who: me, kind: 'withdrawal', what: { ar: 'اعتُمد طلب سحب', en: 'Withdrawal approved' }, target: requestTarget(r.id, r.handle), before: WAITS, after: TO_PAY, confirmed: true, line: did(me, { ar: 'اعتمدتَ سحب', en: 'You approved the withdrawal by' }, { ar: `اعتمدت ${PEOPLE[me].name.ar} سحب`, en: 'approved the withdrawal by' }, r.handle) },
    { patch: { requests: patched(r.id, { stage: 'pay', approvedBy: me, approvedAt: NOW }) } });
}
const moneyOut = (r: Request, me: PersonId, kind: 'withdrawal_paid' | 'withdrawal_rejected', to: Account, note?: string): Draft =>
  ({ kind, by: me, party: r.handle, debit: one('clipper_withdrawing', requestAmount(r)), credit: one(to, requestAmount(r)), source: { label: { ar: `طلب السحب ${r.id}`, en: `Withdrawal ${r.id}` }, sub: 'withdrawals' }, ...(note && { note }) });
export function payRequest(r: Request, me: PersonId, reference: string) {
  decide({ who: me, kind: 'withdrawal', what: { ar: 'سُجّل دفع سحب', en: 'Withdrawal payment recorded' }, target: requestTarget(r.id, r.handle), before: TO_PAY, after: PAID, confirmed: true, line: did(me, { ar: 'سجّلتَ دفع سحب', en: 'You recorded the payment to' }, { ar: `سجّلت ${PEOPLE[me].name.ar} دفع سحب`, en: 'recorded the payment to' }, r.handle) },
    { patch: { requests: patched(r.id, { stage: 'paid', paidBy: me, paidAt: NOW, reference }) }, entries: [moneyOut(r, me, 'withdrawal_paid', 'payout_clearing')] });
}
export function rejectRequest(r: Request, me: PersonId, reason: string) {
  decide({ who: me, kind: 'withdrawal', what: { ar: 'رُفض طلب سحب', en: 'Withdrawal rejected' }, target: requestTarget(r.id, r.handle), before: r.stage === 'approve' ? WAITS : TO_PAY, after: REJECTED, reason, confirmed: true, line: did(me, { ar: 'رفضتَ سحب', en: 'You rejected the withdrawal by' }, { ar: `رفضت ${PEOPLE[me].name.ar} سحب`, en: 'rejected the withdrawal by' }, r.handle) },
    { patch: { requests: patched(r.id, { stage: 'rejected', rejectedBy: me, rejectedAt: NOW, reason }) }, entries: [moneyOut(r, me, 'withdrawal_rejected', 'clipper_available', reason)] });
}

/* ── The ledger's opposite entry ─────────────────────────────────────────── */
/** A reversed reward goes back to the campaign's budget, whatever it was counted from (BR-6.7). */
export const opposite = (r: Entry) => ({ debit: r.credit, credit: r.kind === 'reward_accrued' ? one('campaign_budget', r.debit[0]!.amount) : r.debit });
export function reverseEntry(r: Entry, why: string): string {
  const id = `L-${nextEntry}`;
  decide({ kind: 'ledger', what: { ar: 'سُجّل قيد معاكس', en: 'Opposite entry recorded' }, target: { ar: `${iso(id)} يعاكس ${iso(r.id)}`, en: `${id} reverses ${r.id}` }, reason: why, confirmed: true, line: { ar: `سجّلتَ قيداً يعاكس ${iso(r.id)}`, en: `You recorded an entry that reverses ${r.id}` } }, {
    patch: { entries: world.entries.map((x) => (x.id === r.id ? { ...x, reversedBy: id, can: false } : x)) },
    entries: [{ kind: r.kind === 'reward_accrued' ? 'reward_reversed' : 'manual_adjustment', by: ME, camp: r.camp, party: r.party, media: r.media, ...opposite(r), source: { label: { ar: `يعاكس ${iso(r.id)}`, en: `Reverses ${r.id}` } }, note: why, reverses: r.id }],
  });
  return id;
}

/* ── Campaigns, clients, clippers, settings ──────────────────────────────── */
const STATUS: Record<CampaignStatus, Pair> = { active: { ar: 'نشطة', en: 'Active' }, paused: { ar: 'متوقفة مؤقتاً', en: 'Paused' }, review: REVIEWING, draft: { ar: 'مسودة', en: 'Draft' }, settled: { ar: 'مسوّاة مالياً', en: 'Settled' } };
const askOf = (id: string) => world.open.filter((x) => x.type === 'campaigns' && x.camp === id).map((x) => x.id);
const named = (x: Campaign, ar: (n: string) => string, en: (n: string) => string): Pair => ({ ar: ar(x.name.ar), en: en(x.name.en) });
export function moveCampaign(x: Campaign, to: 'paused' | 'active' | 'draft', reason?: string) {
  const what: Pair = { paused: { ar: 'أُوقفت الحملة مؤقتاً', en: 'Campaign paused' }, active: { ar: 'استؤنفت الحملة', en: 'Campaign resumed' }, draft: { ar: 'أُعيدت الحملة إلى العميل', en: 'Campaign returned to the client' } }[to];
  const line = { paused: named(x, (n) => `أوقفتَ حملة ${n} مؤقتاً`, (n) => `You paused ${n}`), active: named(x, (n) => `استأنفتَ حملة ${n}`, (n) => `You resumed ${n}`), draft: named(x, (n) => `أعدتَ حملة ${n} إلى العميل`, (n) => `You returned ${n} to the client`) }[to];
  decide({ kind: 'campaign', what, line, target: x.name, media: x.media, before: STATUS[x.status], after: STATUS[to], reason }, { done: askOf(x.id), patch: { campaigns: { ...world.campaigns, [x.id]: { ...world.campaigns[x.id], status: to } } } });
}
export function keepRunning(x: Campaign) {
  decide({ kind: 'campaign', what: { ar: 'لم يُقبل طلب إيقاف', en: 'Pause request declined' }, line: named(x, (n) => `أبقيتَ حملة ${n} نشطة`, (n) => `You kept ${n} running`), target: x.name, media: x.media }, { done: askOf(x.id) });
}
export function setTerms(x: Campaign, terms: Terms) {
  decide({ kind: 'campaign', what: { ar: 'حُدّدت شروط الحملة واعتُمدت', en: 'Campaign terms set and approved' }, line: named(x, (n) => `اعتمدتَ شروط حملة ${n}`, (n) => `You approved the terms of ${n}`), target: x.name, media: x.media, before: REVIEWING, after: { ar: 'معتمدة، تنتظر التمويل', en: 'Approved, awaits funding' } }, { done: askOf(x.id), patch: { campaigns: { ...world.campaigns, [x.id]: { terms } } } });
}
const ON: Pair = { ar: 'مفعّل', en: 'Active' }, OFF: Pair = { ar: 'موقوف مؤقتاً', en: 'Suspended' };
export function moveClient(id: string, name: Pair, off: boolean, reason?: string) {
  decide({ kind: 'people', what: off ? { ar: 'أُوقف عميل مؤقتاً', en: 'Client suspended' } : { ar: 'أُعيد تفعيل عميل', en: 'Client reinstated' }, line: off ? { ar: `أوقفتَ ${name.ar} مؤقتاً`, en: `You suspended ${name.en}` } : { ar: `أعدتَ تفعيل ${name.ar}`, en: `You reinstated ${name.en}` }, target: name, before: off ? ON : OFF, after: off ? OFF : ON, reason },
    { patch: { suspendedClients: off ? [...world.suspendedClients, id] : world.suspendedClients.filter((x) => x !== id) } });
}
export function moveClipper(handle: string, to: 'accepted' | 'refused' | 'suspended' | 'reinstated', reason?: string) {
  const who = iso(handle), APPLIED: Pair = { ar: 'ينتظر القرار', en: 'Awaiting a decision' }, OK: Pair = { ar: 'معتمد', en: 'Approved' };
  const [ar, en, lineAr, lineEn, before, after] = ({
    accepted: ['قُبل طلب انضمام', 'Application accepted', `قبلتَ انضمام ${who}`, `You accepted ${handle}`, APPLIED, OK],
    refused: ['رُفض طلب انضمام', 'Application rejected', `رفضتَ انضمام ${who}`, `You rejected ${handle}’s application`, APPLIED, REJECTED],
    suspended: ['أُوقف كليبر مؤقتاً', 'Clipper suspended', `أوقفتَ ${who} مؤقتاً`, `You suspended ${handle}`, OK, OFF],
    reinstated: ['أُعيد تفعيل كليبر', 'Clipper reinstated', `أعدتَ تفعيل ${who}`, `You reinstated ${handle}`, OFF, OK],
  } as const)[to];
  decide({ kind: 'people', what: { ar, en }, line: { ar: lineAr, en: lineEn }, target: { ar: who, en: handle }, before, after, reason },
    { done: [`j${handle}`], patch: { people: { ...world.people, [handle]: to === 'refused' ? 'refused' : to === 'suspended' ? 'suspended' : 'approved' } } });
}
export function saveSetting(key: string, label: Pair, value: string, before: Pair | string | undefined, after: Pair | string | undefined, reason: string) {
  decide({ kind: 'setting', what: SETTING, line: { ar: `غيّرتَ إعداد ${label.ar}`, en: `You changed the setting “${label.en}”` }, target: label, before, after, reason, confirmed: true }, { patch: { settings: { ...world.settings, [key]: { value, by: ME, on: NOW.slice(0, 10) } } } });
}
/** A reply to a message, or to a request that came from the site. */
export function sendReply(x: QueueItem) {
  const who: Pair = typeof x.who === 'string' ? { ar: iso(x.who), en: x.who } : x.who;
  decide({ kind: 'support', what: { ar: 'أُرسل رد', en: 'Reply sent' }, line: { ar: `أرسلتَ الرد إلى ${who.ar}`, en: `You replied to ${who.en}` }, target: { ar: `${x.title.ar} · ${who.ar}`, en: `${x.title.en} · ${who.en}` } }, { done: [x.id] });
}
