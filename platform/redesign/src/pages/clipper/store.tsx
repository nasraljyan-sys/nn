/**
 * What the clipper's screens share while the preview is open. Nothing here is saved.
 * Every amount is derived: rewards from rewardFor(), the balance from the rewards log and the
 * withdrawals. So available + on hold + in an open request + paid always equals the total earned.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { campaign, clips, clipReward, title, type Campaign, type Clip, type Pair, type Platform } from '@/data/demo';
import { rewardFor } from '@/data/rules';

export const TODAY = '2026-12-24';
/** A link that names one campaign sets this first; the campaigns screen opens on it, then clears it. */
export const arrival: { id: string | null } = { id: null };
/** Proposed defaults of the platform's settings, shown as the campaign's written terms. */
export const HOLD_DAYS = 3;
export const MIN_WITHDRAWAL = 5000;
export const FIX_HOURS = 72;
export const APPEAL_DAYS = 7;
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/* ── Accounts ────────────────────────────────────────────────────────────── */
export interface Account { id: string; platform: Platform; handle: string; verified: boolean }
export const accounts: Account[] = [
  { id: 'a1', platform: 'tiktok', handle: '@rayan.demo', verified: true },
  { id: 'a2', platform: 'instagram', handle: '@rayan.demo', verified: true },
  { id: 'a3', platform: 'youtube', handle: '@rayan.demo', verified: true },
  { id: 'a4', platform: 'tiktok', handle: '@rayan.cuts.demo', verified: false },
];
export const qualifying = (c: Campaign) => accounts.filter((a) => a.verified && c.platforms.includes(a.platform));
/** The only budget fact a clipper sees (BR-8.3). */
export const pctLeft = (c: Campaign) => Math.round(((c.budget - c.spent - c.reserved) / c.budget) * 100);

/* ── Clips ───────────────────────────────────────────────────────────────── */
export interface MyClip extends Clip {
  reviewedAt?: string;
  /** Hours left to fix a clip that needs an edit. */
  fixHours?: number;
  /** Exists only on this page, so the shared viewer does not know it. */
  local?: boolean;
  url?: string;
}
const reviewed: Record<string, string> = { c01: '2026-12-03', c04: '2026-12-08', c08: '2026-12-14', c12: '2026-12-19', c15: '2026-12-23' };
const rejectedDemo: MyClip = {
  id: 'r01', media: 'phone', title: title('phone'), campaign: 'orbit', handle: '@rayan.demo', platform: 'tiktok', status: 'rejected', views: 0, reading: 2400,
  source: 'platform', postedAt: '2026-12-19', reviewedAt: '2026-12-20', local: true,
  reason: { code: 'R3', text: { ar: 'الجودة دون الحد المطلوب', en: 'Quality below the minimum' }, note: { ar: 'الصورة مهزوزة، والجهاز خارج الإطار في أول 4 ثوانٍ.', en: 'The picture shakes, and the handset is out of frame for the first 4 seconds.' } },
};
const baseClips: MyClip[] = [
  ...clips.filter((x) => x.handle === '@rayan.demo').map((x): MyClip => ({ ...x, ...(reviewed[x.id] ? { reviewedAt: reviewed[x.id] } : {}), ...(x.id === 'c15' ? { fixHours: 44 } : {}) })),
  rejectedDemo,
].sort((a, b) => b.postedAt.localeCompare(a.postedAt));

/* ── Rewards log: one row per approved reading, on the difference only (BR-5.1) ── */
export interface RewardPart { id: string; clip: string; from: number; to: number; approvedAt: string; releaseAt: string; amount: number; released: boolean }
const readingsApproved: [clip: string, from: number, to: number, approvedAt: string][] = [
  ['c12', 0, 29000, '2026-12-24'],
  ['c01', 160000, 212000, '2026-12-23'],
  ['c08', 0, 61000, '2026-12-20'],
  ['c04', 0, 118000, '2026-12-14'],
  ['c01', 0, 160000, '2026-12-08'],
];
const termsOf = (id: string) => campaign(clips.find((x) => x.id === id)!.campaign);
export const parts: RewardPart[] = readingsApproved.map(([id, from, to, approvedAt], i) => {
  const terms = termsOf(id);
  const releaseAt = addDays(approvedAt, HOLD_DAYS);
  return { id: `${id}-${i}`, clip: id, from, to, approvedAt, releaseAt, released: releaseAt <= TODAY, amount: rewardFor(to, terms).total - (from ? rewardFor(from, terms).total : 0) };
});
export const partsOf = (clipId: string) => parts.filter((x) => x.clip === clipId);

/* ── Withdrawals ─────────────────────────────────────────────────────────── */
export type RequestStatus = 'requested' | 'paid' | 'rejected' | 'cancelled';
export interface Request { id: string; amount: number; askedAt: string; endedAt?: string; status: RequestStatus; why?: Pair }
const pastRequests: Request[] = [
  { id: 'W-109', amount: 59000, askedAt: '2026-12-18', endedAt: '2026-12-19', status: 'paid' },
  { id: 'W-101', amount: 40000, askedAt: '2026-12-11', endedAt: '2026-12-12', status: 'rejected', why: { ar: 'اسم المستلم لا يطابق اسم الحساب. عاد المبلغ إلى رصيدك.', en: 'The recipient’s name did not match the account. The amount went back to your balance.' } },
];
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);

/* ── Notifications ───────────────────────────────────────────────────────── */
export interface Notice { id: string; day: string; time: string; title: Pair; body: Pair; amount?: number; clip?: string; icon?: 'wallet' | 'megaphone' | 'user'; media?: Clip['media']; to: { sub: string; clip?: string; campaign?: string } }
export const notices: Notice[] = [
  { id: 'n1', day: '2026-12-24', time: '11:30', clip: 'c12', title: { ar: 'اعتُمدت 29,000 مشاهدة على «نصيحة أخيرة قبل ما تبدأ»', en: '29,000 views approved on “One last tip before you start”' }, body: { ar: 'مكافأتها قيد الانتظار، وتتاح في 27 ديسمبر.', en: 'The reward is on hold and becomes available on 27 December.' }, amount: 14500, to: { sub: 'wallet' } },
  { id: 'n2', day: '2026-12-24', time: '09:30', clip: 'c23', title: { ar: 'وصلنا مقطعك «طبقة طبقة»', en: 'We received “Layer by layer”' }, body: { ar: 'هو الآن قيد المراجعة في حملة افتتاح فرع الدمام.', en: 'It is under review for the Dammam branch opening.' }, to: { sub: 'clips', clip: 'c23' } },
  { id: 'n3', day: '2026-12-23', time: '14:00', clip: 'c15', title: { ar: 'مقطعك «لا تفتح محل قبل ما تحسب الإيجار» بحاجة لتعديل', en: '“Don’t open before you work out the rent” needs an edit' }, body: { ar: 'الوصف أو الوسم ناقص. أمامك 72 ساعة من وقت الطلب.', en: 'The caption or tag is missing. You have 72 hours from the request.' }, to: { sub: 'clips', clip: 'c15' } },
  { id: 'n4', day: '2026-12-23', time: '09:00', icon: 'wallet', title: { ar: 'مكافأة أصبحت متاحة للسحب', en: 'A reward is now available to withdraw' }, body: { ar: 'عن مقطع «وش أول شيء تغيّره اليوم؟».', en: 'For “What would you change first today?”.' }, amount: 30500, to: { sub: 'wallet' } },
  { id: 'n6', day: '2026-12-20', time: '18:15', media: 'phone', title: { ar: 'رُفض مقطعك «أول نظرة على الجهاز»', en: '“First look at the handset” was rejected' }, body: { ar: 'السبب مكتوب مع المقطع. يمكنك الاعتراض حتى 27 ديسمبر.', en: 'The reason is written with the clip. You can appeal until 27 December.' }, to: { sub: 'clips', clip: 'r01' } },
  { id: 'n5', day: '2026-12-19', time: '14:30', icon: 'wallet', title: { ar: 'دُفع طلب السحب W-109', en: 'Withdrawal W-109 was paid' }, body: { ar: 'طلبته في 18 ديسمبر.', en: 'You asked for it on 18 December.' }, amount: 59000, to: { sub: 'wallet' } },
  { id: 'n7', day: '2026-12-15', time: '10:00', media: 'phone', title: { ar: 'فُتحت حملة «أول نظرة على الجهاز»', en: 'The campaign “First look at the handset” is open' }, body: { ar: 'تقبل المقاطع من تيك توك ويوتيوب.', en: 'It takes clips from TikTok and YouTube.' }, to: { sub: 'campaigns', campaign: 'orbit' } },
];

/* ── Shared state ────────────────────────────────────────────────────────── */
interface Store {
  mine: MyClip[];
  find: (id: string) => MyClip | undefined;
  joined: Set<string>;
  join: (id: string) => void;
  /** Returns the new clip's id. */
  submitClip: (x: { campaign: string; platform: Platform; url: string; handle: string }) => string;
  taken: (url: string) => boolean;
  resubmit: (id: string) => void;
  appealed: Set<string>;
  appeal: (id: string) => void;
  requests: Request[];
  open: Request | undefined;
  ask: (amount: number) => void;
  cancel: () => void;
  wallet: { available: number; held: number; reserved: number; paid: number; earned: number; nextRelease: RewardPart | undefined };
  read: Set<string>;
  markRead: (ids: string[]) => void;
  unread: number;
  /** Campaign shown in the detail panel, clip opened in the list, campaign carried into the submit flow. */
  picked: string; pick: (id: string) => void;
  opened: string | null; openClip: (id: string | null) => void;
  submitFor: string | null; setSubmitFor: (id: string | null) => void;
  sheet: { kind: 'fix' | 'appeal' | 'watch'; id: string } | null;
  setSheet: (s: Store['sheet']) => void;
}
const Ctx = createContext<Store | null>(null);
export function useClipper(): Store { const v = useContext(Ctx); if (!v) throw new Error('useClipper outside ClipperStore'); return v; }

export function ClipperStore({ children }: { children: ReactNode }) {
  const [mine, setMine] = useState(baseClips);
  const [joined, setJoined] = useState(() => new Set(['duha', 'league', 'corner', 'orbit']));
  const [appealed, setAppealed] = useState(() => new Set<string>());
  const [requests, setRequests] = useState(pastRequests);
  const [read, setRead] = useState(() => new Set(['n2', 'n5', 'n6', 'n7']));
  const [picked, pick] = useState(() => arrival.id ?? 'dunes');
  const [opened, openClip] = useState<string | null>(null);
  const [submitFor, setSubmitFor] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Store['sheet']>(null);

  const value = useMemo<Store>(() => {
    const open = requests.find((r) => r.status === 'requested');
    const reserved = open?.amount ?? 0;
    const paid = sum(requests.filter((r) => r.status === 'paid').map((r) => r.amount));
    const held = sum(parts.filter((x) => !x.released).map((x) => x.amount));
    const released = sum(parts.filter((x) => x.released).map((x) => x.amount));
    const earned = sum(mine.filter((x) => x.status === 'approved').map((x) => clipReward(x).total));
    const available = released - paid - reserved;
    if (import.meta.env.DEV && available + held + reserved + paid !== earned) console.error('The demo wallet does not add up.');
    const nextRelease = parts.filter((x) => !x.released).sort((a, b) => a.releaseAt.localeCompare(b.releaseAt))[0];
    return {
      mine, find: (id) => mine.find((x) => x.id === id),
      joined, join: (id) => setJoined((s) => new Set(s).add(id)),
      submitClip: ({ campaign: id, platform, url, handle }) => {
        const key = `s${mine.length}`;
        setMine((v) => [{ id: key, media: campaign(id).media, title: campaign(id).name, campaign: id, handle, platform, status: 'review', views: 0, source: 'platform', postedAt: TODAY, waitingHours: 0, local: true, url }, ...v]);
        return key;
      },
      taken: (url) => mine.some((x) => x.url === url),
      resubmit: (id) => setMine((v) => v.map((x) => (x.id === id ? { ...x, status: 'review' as const, waitingHours: 0 } : x))),
      appealed, appeal: (id) => setAppealed((s) => new Set(s).add(id)),
      requests, open,
      ask: (amount) => setRequests((v) => [{ id: `W-${117 + v.length}`, amount, askedAt: TODAY, status: 'requested' }, ...v]),
      cancel: () => setRequests((v) => v.map((r) => (r.status === 'requested' ? { ...r, status: 'cancelled' as const, endedAt: TODAY } : r))),
      wallet: { available, held, reserved, paid, earned, nextRelease },
      read, markRead: (ids) => setRead((s) => new Set([...s, ...ids])),
      unread: notices.filter((n) => !read.has(n.id)).length,
      picked, pick, opened, openClip, submitFor, setSubmitFor, sheet, setSheet,
    };
  }, [mine, joined, appealed, requests, read, picked, opened, submitFor, sheet]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
