/**
 * People, the moment the demo is frozen at, and the withdrawal requests.
 * Facts only: what happens to them in this visit lives in store.ts.
 */
import { clip, clipReward, title, type MediaKey, type Pair } from '@/data/demo';

export type PersonId = 'abdullah' | 'hind' | 'faisal' | 'sara' | 'system';
export const PEOPLE: Record<PersonId, { name: Pair; role: Pair }> = {
  abdullah: { name: { ar: 'عبدالله', en: 'Abdullah' }, role: { ar: 'مالك الوكالة', en: 'Agency owner' } },
  hind: { name: { ar: 'هند', en: 'Hind' }, role: { ar: 'مالية', en: 'Finance' } },
  faisal: { name: { ar: 'فيصل', en: 'Faisal' }, role: { ar: 'مدير حملات', en: 'Campaign manager' } },
  sara: { name: { ar: 'سارة', en: 'Sara' }, role: { ar: 'مراجِعة', en: 'Reviewer' } },
  system: { name: { ar: 'النظام', en: 'System' }, role: { ar: 'تلقائي', en: 'Automatic' } },
};
/** The signed-in person of the admin preview. */
export const ME: PersonId = 'abdullah';
/** The moment this demo is frozen at. */
export const NOW = '2026-12-24T14:30';
export const hoursSince = (at: string) => Math.max(0, Math.round((Date.parse(`${NOW}:00Z`) - Date.parse(`${at}:00Z`)) / 36e5));
export const hoursAgo = (h: number) => new Date(Date.parse(`${NOW}:00Z`) - h * 36e5).toISOString().slice(0, 16);

/** Keeps a handle or a request number in its own direction inside an Arabic sentence. */
export const iso = (s: string) => `\u2066${s}\u2069`;
/** «عنوان المقطع · @handle» and «W-118 · @handle», readable in both directions. */
export const clipTarget = (m: MediaKey, handle: string): Pair => ({ ar: `${title(m).ar} · ${iso(handle)}`, en: `${title(m).en} · ${iso(handle)}` });
export const requestTarget = (id: string, handle: string): Pair => ({ ar: `${iso(id)} · ${iso(handle)}`, en: `${iso(id)} · ${iso(handle)}` });

/* ── Withdrawal requests. Each amount is exactly the reward of the clips it came from. ───── */
export type Stage = 'approve' | 'pay' | 'paid' | 'rejected';
export interface Request {
  id: string; handle: string; stage: Stage; at: string; clips: string[]; holder: Pair; bank: Pair; last4: string;
  /** Halalas. Only for a request that asked for part of a clip's reward. */
  part?: number;
  /** Who accepted the clips behind the balance: that person may not handle the request (BR-1.2). */
  acceptedBy: PersonId;
  nameMatches: boolean;
  approvedBy?: PersonId; approvedAt?: string; paidBy?: PersonId; paidAt?: string; reference?: string;
  rejectedBy?: PersonId; rejectedAt?: string; reason?: Pair | string;
}
const R = (x: Partial<Request> & Pick<Request, 'id' | 'handle' | 'stage' | 'at' | 'clips' | 'holder' | 'bank' | 'last4'>): Request => ({ acceptedBy: 'sara', nameMatches: true, ...x });
const bank = { ahli: { ar: 'حساب بنكي', en: 'Bank account' }, wallet: { ar: 'محفظة رقمية', en: 'Digital wallet' } };
const holder = { rayan: { ar: 'ريان م.', en: 'Rayan M.' }, layan: { ar: 'ليان ع.', en: 'Layan A.' }, majed: { ar: 'ماجد ح.', en: 'Majed H.' }, noura: { ar: 'نورة س.', en: 'Noura S.' }, sami: { ar: 'سامي ق.', en: 'Sami Q.' } };
export const REQUESTS: Request[] = [
  R({ id: 'W-116', handle: '@sami.demo', stage: 'approve', at: '2026-12-22T18:05', clips: ['c19'], holder: holder.sami, bank: bank.ahli, last4: '7730' }),
  R({ id: 'W-117', handle: '@majed.demo', stage: 'approve', at: '2026-12-23T19:40', clips: ['c21', 'c03'], holder: holder.majed, bank: bank.ahli, last4: '2046' }),
  R({ id: 'W-118', handle: '@noura.demo', stage: 'pay', at: '2026-12-24T08:20', clips: ['c22'], holder: holder.noura, bank: bank.wallet, last4: '9152', approvedBy: 'hind', approvedAt: '2026-12-24T09:12' }),
  R({ id: 'W-115', handle: '@layan.demo', stage: 'pay', at: '2026-12-23T10:30', clips: ['c02'], holder: holder.layan, bank: bank.ahli, last4: '6614', approvedBy: 'abdullah', approvedAt: '2026-12-24T12:41' }),
  R({ id: 'W-113', handle: '@majed.demo', stage: 'paid', at: '2026-12-22T09:00', clips: ['c09', 'c24'], holder: holder.majed, bank: bank.ahli, last4: '2046', approvedBy: 'hind', approvedAt: '2026-12-23T10:15', paidBy: 'abdullah', paidAt: '2026-12-23T15:20', reference: 'SIM-0113' }),
  R({ id: 'W-111', handle: '@noura.demo', stage: 'paid', at: '2026-12-20T13:12', clips: ['c05', 'c10'], holder: holder.noura, bank: bank.wallet, last4: '9152', approvedBy: 'abdullah', approvedAt: '2026-12-21T09:40', paidBy: 'hind', paidAt: '2026-12-21T12:05', reference: 'SIM-0111' }),
  R({ id: 'W-109', handle: '@rayan.demo', stage: 'paid', at: '2026-12-18T20:26', clips: ['c04'], holder: holder.rayan, bank: bank.ahli, last4: '4821', approvedBy: 'abdullah', approvedAt: '2026-12-19T10:02', paidBy: 'hind', paidAt: '2026-12-19T14:30', reference: 'SIM-0109' }),
  R({ id: 'W-108', handle: '@layan.demo', stage: 'paid', at: '2026-12-17T11:50', clips: ['c07', 'c17'], holder: holder.layan, bank: bank.ahli, last4: '6614', approvedBy: 'hind', approvedAt: '2026-12-18T09:25', paidBy: 'abdullah', paidAt: '2026-12-18T16:10', reference: 'SIM-0108' }),
  R({ id: 'W-106', handle: '@sami.demo', stage: 'paid', at: '2026-12-15T17:33', clips: ['c06'], holder: holder.sami, bank: bank.ahli, last4: '7730', approvedBy: 'hind', approvedAt: '2026-12-16T11:00', paidBy: 'abdullah', paidAt: '2026-12-16T13:45', reference: 'SIM-0106' }),
  R({ id: 'W-110', handle: '@sami.demo', stage: 'rejected', at: '2026-12-19T22:08', clips: ['c11'], holder: { ar: 'خالد ن.', en: 'Khalid N.' }, bank: bank.wallet, last4: '3398', nameMatches: false, rejectedBy: 'hind', rejectedAt: '2026-12-20T10:20', reason: { ar: 'اسم المستلم لا يطابق اسم حسابك. أضف وسيلة صرف باسمك ثم أعد الطلب.', en: 'The recipient’s name is not the name on your account. Add a payout method in your name, then ask again.' } }),
  R({ id: 'W-101', handle: '@rayan.demo', stage: 'rejected', at: '2026-12-11T21:15', clips: ['c01'], part: 40000, holder: { ar: 'سعد ر.', en: 'Saad R.' }, bank: bank.wallet, last4: '5506', nameMatches: false, rejectedBy: 'hind', rejectedAt: '2026-12-12T10:40', reason: { ar: 'اسم المستلم لا يطابق اسم الحساب. عاد المبلغ إلى رصيدك.', en: 'The recipient’s name did not match the account. The amount went back to your balance.' } }),
];
export const requestAmount = (r: Request) => r.part ?? r.clips.reduce((s, id) => s + clipReward(clip(id)).total, 0);
export const isOpen = (r: Request) => r.stage === 'approve' || r.stage === 'pay';
