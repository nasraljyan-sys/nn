/**
 * Navigation of the admin dashboard, and the demo queue its counts come from.
 * One list feeds the side navigation, «العمل الآن» and every queue screen, so a count can never
 * disagree with the screen it points to. Money is computed with rewardFor(), never typed in.
 */
import type { NavGroup } from '@/shell/PanelShell';
import { campaign, campaigns, clip, clipReward, clips, title, type Campaign, type Clip, type MediaKey, type Pair, type Platform } from '@/data/demo';
import { rewardFor } from '@/data/rules';

type T = (ar: string, en: string) => string;

/* ── Navigation ──────────────────────────────────────────────────────────── */
export const adminTabs = ['', 'review', 'campaigns', 'withdrawals'];
/** `short` keeps the tab bar's labels on one line on phones. */
export function adminNav(t: T, n: Record<QueueType, number>, short = false): NavGroup[] {
  return [
    {
      title: t('التشغيل', 'Operations'), items: [
        { sub: '', icon: 'grid', label: t('العمل الآن', 'Work now') },
        { sub: 'review', icon: 'clip', label: short ? t('المراجعة', 'Review') : t('مراجعة المقاطع', 'Clip review'), count: n.review },
        { sub: 'views', icon: 'eye', label: t('قراءات المشاهدات', 'View readings'), count: n.views, later: true },
        { sub: 'appeals', icon: 'scale', label: t('الاعتراضات', 'Appeals'), count: n.appeals },
        { sub: 'flags', icon: 'flag', label: t('البلاغات', 'Flags'), count: n.flags, later: true },
      ],
    },
    {
      title: t('الحملات والعملاء', 'Campaigns and clients'), items: [
        { sub: 'campaigns', icon: 'megaphone', label: t('الحملات', 'Campaigns') },
        { sub: 'clients', icon: 'building', label: t('العملاء', 'Clients') },
        { sub: 'clippers', icon: 'users', label: t('الكليبرز', 'Clippers') },
        { sub: 'requests', icon: 'inbox', label: t('الطلبات', 'Requests'), count: n.requests, later: true },
      ],
    },
    {
      title: t('المالية', 'Finance'), items: [
        { sub: 'withdrawals', icon: 'wallet', label: t('السحوبات', 'Withdrawals'), count: n.withdrawals },
        { sub: 'ledger', icon: 'table', label: t('الدفتر المالي', 'Ledger') },
        { sub: 'rewards', icon: 'gift', label: t('المكافآت', 'Rewards'), later: true },
        { sub: 'reports', icon: 'chart', label: t('التقارير', 'Reports'), later: true },
      ],
    },
    {
      title: t('المحتوى والدعم', 'Content and support'), items: [
        { sub: 'content', icon: 'book', label: t('واجهة الموقع', 'Site content') },
        { sub: 'support', icon: 'support', label: t('الدعم', 'Support'), count: n.support, later: true },
      ],
    },
    {
      title: t('النظام', 'System'), items: [
        { sub: 'settings', icon: 'sliders', label: t('الإعدادات', 'Settings') },
        { sub: 'audit', icon: 'shield', label: t('سجل التدقيق', 'Audit log') },
        { sub: 'team', icon: 'user', label: t('الفريق', 'Team'), later: true },
      ],
    },
  ];
}

/* ── Campaigns: the shared six, plus states the shared list does not show ─── */
const base = (id: string) => campaign(id);
export const allCampaigns: Campaign[] = [
  ...campaigns,
  { ...base('league'), id: 'skills', name: { ar: 'تحدي المهارات', en: 'Skills challenge' }, status: 'paused', budget: 300000, spent: 58000, reserved: 0, views: 145000, accepted: 5, submitted: 8, clippers: 4, startsAt: '2026-12-08', endsAt: '2027-01-20' },
  { ...base('dunes'), id: 'camp', name: { ar: 'مخيم الشتاء', en: 'Winter camp' }, status: 'review', budget: 700000, spent: 0, reserved: 0, views: 0, accepted: 0, submitted: 0, clippers: 0, startsAt: '2027-01-08', endsAt: '2027-02-28' },
  { ...base('corner'), id: 'menu', name: { ar: 'القائمة الجديدة', en: 'The new menu' }, status: 'settled', budget: 300000, spent: 274400, reserved: 0, views: 392000, accepted: 16, submitted: 21, clippers: 9, startsAt: '2026-10-20', endsAt: '2026-11-20' },
];
/** Shared campaigns have a page of their own in the preview; the three local ones do not. */
export const findCampaign = (id: string): Campaign => allCampaigns.find((x) => x.id === id) ?? campaign(id);
/** Share of the rewards budget that is spent or held, 0 to 100. */
export const usedShare = (x: Campaign) => (x.budget ? ((x.spent + x.reserved) / x.budget) * 100 : 0);
export const leftOf = (x: Campaign) => (x.status === 'settled' ? 0 : x.budget - x.spent - x.reserved);

/* ── Clips awaiting a decision, longest wait first ───────────────────────── */
export interface Round { at: string; text: Pair; note: Pair; code: string }
export interface ReviewClip {
  id: string; media: MediaKey; title: Pair; campaign: string; handle: string; platform: Platform;
  reading: number; source: 'platform' | 'manual'; postedAt: string; hours: number;
  /** The day the clipper's account on this platform was verified. */
  verified: string;
  opinion?: { v: 'like' | 'dislike'; note?: Pair };
  rounds: Round[];
}
const verified: Record<string, string> = { '@rayan.demo': '2026-11-19', '@layan.demo': '2026-11-20', '@noura.demo': '2026-11-23', '@sami.demo': '2026-11-21', '@turki.demo': '2026-12-09', '@hala.demo': '2026-12-03' };
const fromDemo = (x: Clip): ReviewClip => ({ id: x.id, media: x.media, title: x.title, campaign: x.campaign, handle: x.handle, platform: x.platform, reading: x.reading ?? 0, source: x.source, postedAt: x.postedAt, hours: x.waitingHours ?? 0, verified: verified[x.handle] ?? '2026-11-20', rounds: [] });
const local = (id: string, media: MediaKey, camp: string, handle: string, platform: Platform, reading: number, postedAt: string, hours: number, extra: Partial<ReviewClip> = {}): ReviewClip =>
  ({ id, media, title: title(media), campaign: camp, handle, platform, reading, source: 'platform', postedAt, hours, verified: verified[handle] ?? '2026-11-20', rounds: [], ...extra });
export const reviewClips: ReviewClip[] = [
  ...clips.filter((x) => x.status === 'review').map(fromDemo).map((x): ReviewClip =>
    x.id === 'c13' ? { ...x, opinion: { v: 'like' } }
      : x.id === 'c20' ? { ...x, opinion: { v: 'like', note: { ar: 'النتيجة واضحة، وصوت الملعب ممتاز.', en: 'The score is clear and the pitch sound is great.' } } } : x),
  local('r01', 'burger', 'corner', '@sami.demo', 'tiktok', 22600, '2026-12-21', 28, {
    rounds: [{ at: '2026-12-22', code: 'F2', text: { ar: 'إفصاح الإعلان ناقص', en: 'Ad disclosure missing' }, note: { ar: 'أضف كلمة «إعلان» في أول المقطع، ثم أعد تسليمه.', en: 'Add the word “إعلان” (ad) at the start of the clip, then resubmit.' } }],
  }),
  local('r02', 'phone', 'orbit', '@turki.demo', 'youtube', 6400, '2026-12-23', 20, { opinion: { v: 'dislike', note: { ar: 'نفضّل أن يظهر الجهاز في اليد من البداية.', en: 'We would rather see the handset in hand from the start.' } } }),
  local('r03', 'desert', 'dunes', '@hala.demo', 'instagram', 8900, '2026-12-23', 12),
].sort((a, b) => b.hours - a.hours);
export const heldFor = (x: ReviewClip) => rewardFor(x.reading, campaign(x.campaign));

/* ── Withdrawals: the same requests as Withdrawals.tsx, each worth exactly its clips ─────── */
const rewardOf = (ids: string[]) => ids.reduce((s, id) => s + clipReward(clip(id)).total, 0);
const request = (id: string, handle: string, step: 'approve' | 'pay', hours: number, ids: string[]) => ({ id, handle, step, hours, amount: rewardOf(ids) });
export const openWithdrawals = [
  request('W-116', '@sami.demo', 'approve', 44, ['c19']),
  request('W-117', '@majed.demo', 'approve', 19, ['c21', 'c03']),
  request('W-118', '@noura.demo', 'approve', 6, ['c22']),
  request('W-114', '@rayan.demo', 'pay', 41, ['c01']),
  request('W-115', '@layan.demo', 'pay', 28, ['c02']),
];
const paidClips: Record<string, string[]> = { '@majed.demo': ['c09', 'c24'], '@noura.demo': ['c05', 'c10'], '@rayan.demo': ['c04', 'c08'], '@layan.demo': ['c07', 'c17'], '@sami.demo': ['c06'] };

/* ── Clippers ────────────────────────────────────────────────────────────── */
export type ClipperStatus = 'approved' | 'suspended' | 'applied';
export interface AdminClipper {
  handle: string; city: Pair; joined: string; status: ClipperStatus; platforms: Platform[];
  accepted: number; rejected: number; views: number;
  /** Halalas. due = earned − paid − withdrawing. */
  earned: number; paid: number; withdrawing: number; due: number;
  flags: number; work: { campaign: string; views: number; reward: number }[];
  /** Applicants only. */
  hours?: number; note?: Pair; samples?: MediaKey[];
}
const RUH: Pair = { ar: 'الرياض', en: 'Riyadh' }, JED: Pair = { ar: 'جدة', en: 'Jeddah' }, DMM: Pair = { ar: 'الدمام', en: 'Dammam' }, MED: Pair = { ar: 'المدينة', en: 'Madinah' }, AHB: Pair = { ar: 'أبها', en: 'Abha' };
type Row = [handle: string, city: Pair, joined: string, platforms: Platform[], rejected: number, flags: number, work?: Record<string, number[]>, status?: ClipperStatus];
/** Thousands of approved views per accepted clip. With the shared clips they add up to each campaign's totals. */
const rows: Row[] = [
  ['@rayan.demo', RUH, '2026-11-18', ['tiktok', 'instagram', 'youtube'], 0, 0],
  ['@layan.demo', JED, '2026-11-19', ['instagram', 'tiktok'], 1, 0],
  ['@majed.demo', RUH, '2026-11-19', ['youtube', 'tiktok', 'instagram'], 0, 0],
  ['@noura.demo', DMM, '2026-11-22', ['tiktok', 'instagram'], 1, 0],
  ['@sami.demo', JED, '2026-11-20', ['youtube', 'tiktok'], 2, 1],
  ['@turki.demo', RUH, '2026-11-28', ['tiktok', 'youtube'], 3, 0, { duha: [6, 6], league: [15, 23, 28, 27, 20], corner: [22, 21, 12], orbit: [17, 24] }],
  ['@khalid.demo', MED, '2026-11-29', ['youtube', 'instagram'], 1, 0, { duha: [6, 6, 6], league: [16, 27, 18], dunes: [25, 24, 25], orbit: [22, 12] }],
  ['@yazan.demo', DMM, '2026-11-26', ['tiktok'], 4, 1, { duha: [6, 6], league: [28], corner: [44, 12, 33, 27] }],
  ['@reema.demo', RUH, '2026-11-27', ['tiktok', 'instagram'], 1, 0, { duha: [6, 6, 6], summer: [33, 27, 30], corner: [32, 16] }],
  ['@hala.demo', AHB, '2026-12-02', ['instagram'], 0, 0, { duha: [16, 6], summer: [35, 34, 17], dunes: [25, 21] }],
  ['@lama.demo', JED, '2026-11-30', ['instagram', 'tiktok'], 2, 0, { duha: [6, 6, 6], summer: [21, 26], corner: [22, 20, 13, 15] }],
  ['@mishal.demo', RUH, '2026-12-01', ['tiktok', 'youtube'], 1, 0, { duha: [6, 6, 6, 6], league: [26, 28, 29], dunes: [31] }],
  ['@badr.demo', DMM, '2026-12-04', ['tiktok'], 5, 0, { duha: [6, 6], league: [24, 21, 20], corner: [14] }, 'suspended'],
  ['@dana.demo', MED, '2026-12-05', ['instagram'], 0, 0, { duha: [6], summer: [26], corner: [28] }],
  ['@omar.demo', RUH, '2026-12-05', ['tiktok'], 2, 0, { duha: [6, 6], league: [18], corner: [13, 16] }],
  ['@joud.demo', JED, '2026-12-08', ['instagram'], 0, 0, { summer: [11], corner: [17, 14] }],
  ['@salem.demo', AHB, '2026-12-10', ['youtube'], 1, 0, { duha: [6], league: [20], orbit: [14] }],
  ['@shahad.demo', RUH, '2026-12-11', ['tiktok'], 1, 0, { duha: [6], league: [15], corner: [13] }],
];
export const clippers: AdminClipper[] = rows.map(([handle, city, joined, platforms, rejected, flags, work, status = 'approved']) => {
  const list = work
    ? Object.entries(work).flatMap(([camp, k]) => k.map((v) => ({ campaign: camp, views: v * 1000, reward: rewardFor(v * 1000, campaign(camp)).total })))
    : clips.filter((x) => x.handle === handle && x.status === 'approved').map((x) => ({ campaign: x.campaign, views: x.views, reward: clipReward(x).total }));
  const earned = list.reduce((s, x) => s + x.reward, 0);
  const paid = rewardOf(paidClips[handle] ?? []);
  const withdrawing = openWithdrawals.filter((x) => x.handle === handle).reduce((s, x) => s + x.amount, 0);
  return { handle, city, joined, platforms, status, rejected, paid, withdrawing, flags, accepted: list.length, views: list.reduce((s, x) => s + x.views, 0), earned, due: earned - paid - withdrawing, work: list };
});
const applicant = (handle: string, city: Pair, joined: string, platforms: Platform[], hours: number, samples: MediaKey[], note: Pair): AdminClipper =>
  ({ handle, city, joined, status: 'applied', platforms, accepted: 0, rejected: 0, views: 0, earned: 0, paid: 0, withdrawing: 0, due: 0, flags: 0, work: [], hours, samples, note });
export const applicants: AdminClipper[] = [
  applicant('@hadeel.demo', JED, '2026-12-23', ['tiktok', 'instagram'], 40, ['p03', 'p07', 'coffee'], { ar: 'أقصّ حلقات بودكاست منذ سنتين، وأكتب الترجمة بنفسي.', en: 'I have cut podcast episodes for two years, and write the captions myself.' }),
  applicant('@nawaf.demo', RUH, '2026-12-23', ['youtube'], 22, ['football', 'phone'], { ar: 'تركيزي على الرياضة والتقنية.', en: 'I focus on sport and tech.' }),
  applicant('@ghada.demo', DMM, '2026-12-24', ['instagram', 'tiktok'], 8, ['burger', 'coffee'], { ar: 'أصوّر وأقصّ مقاطع المطاعم في الشرقية.', en: 'I film and cut restaurant clips in the Eastern Province.' }),
];

/* ── Appeals still open, the same ones Appeals.tsx lists ─────────────────── */
export const openAppeals: { id: string; clip?: string; media: MediaKey; campaign: string; handle: string; hours: number; against: Pair }[] = [
  { id: 'a1', clip: 'c16', media: 'p06', campaign: 'duha', handle: '@sami.demo', hours: 52, against: { ar: 'رفض: المعنى تغيّر', en: 'Rejected: meaning changed' } },
  { id: 'a2', media: 'burger', campaign: 'corner', handle: '@yazan.demo', hours: 11, against: { ar: 'رفض: جودة دون الحد', en: 'Rejected: below quality' } },
];

/** Today's money, from the same rows. All simulated. */
export const moneyNow = {
  /** Owed to clippers and not in a withdrawal: available, or still in the hold time. */
  due: clippers.reduce((s, x) => s + x.due, 0),
  withdrawing: openWithdrawals.reduce((s, x) => s + x.amount, 0),
  paid: clippers.reduce((s, x) => s + x.paid, 0),
  /** Client money in running campaigns that is not spent yet. */
  clientFunds: campaigns.reduce((s, x) => s + x.budget - x.spent, 0),
};

/* ── The single work queue ───────────────────────────────────────────────── */
export type QueueType = 'review' | 'views' | 'appeals' | 'flags' | 'withdrawals' | 'campaigns' | 'applicants' | 'requests' | 'support';
/** Hours the team aims for, by type. Demo values: the owner has not set them. */
export const TARGET: Record<QueueType, number> = { review: 24, views: 24, appeals: 48, flags: 24, withdrawals: 48, campaigns: 48, applicants: 72, requests: 24, support: 24 };
export interface QueueItem {
  id: string; type: QueueType; title: Pair; who: Pair | string; hours: number;
  media?: MediaKey;
  /** The shared clip it is about, when there is one. */
  clip?: string;
  why: Pair;
  /** Halalas at stake, shown after `why`. */
  amount?: number;
  /** View readings only. */
  reading?: { now: number; next: number; source: 'platform' | 'manual' };
  message?: Pair;
}
const reading = (id: string, clipId: string, next: number, hours: number, source: 'platform' | 'manual' = 'platform'): QueueItem => {
  const x = clip(clipId);
  return { id, type: 'views', clip: clipId, title: x.title, who: x.handle, hours, media: x.media, why: { ar: 'مشاهدة لم تُعتمد', en: 'views to approve' }, reading: { now: x.views, next, source } };
};
export const queue: QueueItem[] = [
  ...reviewClips.map((x): QueueItem => {
    const r = heldFor(x);
    return { id: x.id, type: 'review', title: x.title, who: x.handle, hours: x.hours, media: x.media, ...(r.belowMin ? { why: { ar: 'مشاهداته دون الحد الأدنى', en: 'Below the minimum views' } } : { why: x.rounds.length ? { ar: 'بعد تعديل، محجوز له', en: 'Resubmitted, held' } : { ar: 'محجوز له', en: 'Held for it' }, amount: r.total }) };
  }),
  reading('v1', 'c01', 221400, 19), reading('v2', 'c22', 163200, 9), reading('v3', 'c21', 114700, 9), reading('v4', 'c11', 41500, 4, 'manual'),
  ...openAppeals.map((x): QueueItem => ({ id: x.id, type: 'appeals', title: title(x.media), who: x.handle, hours: x.hours, media: x.media, why: x.against })),
  { id: 'f1', type: 'flags', clip: 'c19', title: title('football'), who: '@sami.demo', media: 'football', hours: 17, why: { ar: 'يوقف سحبه حتى يُحسم', en: 'Holds up his withdrawal' }, message: { ar: 'فتحه النظام: المشاهدات نقصت بين قراءتين، من 189,300 إلى 187,000.', en: 'Opened by the system: views fell between two readings, from 189,300 to 187,000.' } },
  { id: 'f2', type: 'flags', title: title('burger'), who: '@yazan.demo', media: 'burger', hours: 6, why: { ar: 'قفزت المشاهدات 4 أضعاف', en: 'Views jumped fourfold' }, message: { ar: 'فتحه النظام: 11,000 مشاهدة عند 14:00، ثم 44,000 عند 16:00.', en: 'Opened by the system: 11,000 views at 14:00, then 44,000 at 16:00.' } },
  ...openWithdrawals.map((x): QueueItem => ({ id: x.id, type: 'withdrawals', title: x.step === 'approve' ? { ar: `طلب سحب ${x.id}`, en: `Withdrawal ${x.id}` } : { ar: `دفع السحب ${x.id}`, en: `Pay ${x.id}` }, who: x.handle, hours: x.hours, amount: x.amount, why: x.step === 'approve' ? { ar: 'ينتظر الاعتماد', en: 'Awaits approval' } : { ar: 'ينتظر الدفع', en: 'Awaits payment' } })),
  { id: 'm1', type: 'campaigns', title: { ar: 'مخيم الشتاء', en: 'Winter camp' }, who: { ar: 'مسار للرحلات', en: 'Masar Trips' }, media: 'desert', hours: 21, why: { ar: 'تنتظر الشروط والاعتماد', en: 'Awaits terms and approval' } },
  { id: 'm2', type: 'campaigns', title: { ar: 'أهداف دوري الحي', en: 'Neighbourhood league goals' }, who: { ar: 'ملاعب الحي', en: 'Hayy Pitches' }, media: 'football', hours: 5, why: { ar: 'طلب العميل إيقافها مؤقتاً', en: 'The client asked to pause it' } },
  ...applicants.map((x): QueueItem => ({ id: `j${x.handle}`, type: 'applicants', title: { ar: 'طلب انضمام', en: 'Application to join' }, who: x.handle, media: x.samples![0]!, hours: x.hours!, why: { ar: x.samples!.length === 2 ? 'نموذجان من عمله' : `${x.samples!.length} نماذج من عمله`, en: `${x.samples!.length} samples of work` } })),
  { id: 'q1', type: 'requests', title: { ar: 'طلب حملة من الموقع', en: 'Campaign request from the site' }, who: { ar: 'مخبز الحارة', en: 'Hara Bakery' }, hours: 26, why: { ar: 'أول تواصل، بلا رد', en: 'First contact, no reply yet' }, message: { ar: 'عندنا 4 حلقات عن الخَبز ونبغى مقاطع قصيرة منها. كم تحتاجون وقت للبداية؟', en: 'We have 4 episodes about baking and want short clips from them. How long before we can start?' } },
  { id: 'q2', type: 'requests', title: { ar: 'طلب حملة من الموقع', en: 'Campaign request from the site' }, who: { ar: 'بودكاست على مهل', en: 'Slowly Podcast' }, hours: 3, why: { ar: 'أول تواصل، بلا رد', en: 'First contact, no reply yet' }, message: { ar: 'نسجّل حلقة كل أسبوع، ونبحث عن من يقصّها وينشرها.', en: 'We record an episode a week and need someone to cut and post it.' } },
  { id: 's1', type: 'support', title: { ar: 'متى تصل المشاهدات الجديدة؟', en: 'When do new views arrive?' }, who: '@noura.demo', hours: 6, why: { ar: 'تنتظر رداً', en: 'Awaits a reply' }, message: { ar: 'مقطعي وصل 163 ألف مشاهدة على تيك توك، والرقم عندي ما تغيّر.', en: 'My clip reached 163K views on TikTok, but the figure here has not moved.' } },
  { id: 's2', type: 'support', title: { ar: 'سؤال عن تقرير الأسبوع', en: 'About this week’s report' }, who: { ar: 'برجر الزاوية', en: 'Corner Burger' }, hours: 2, why: { ar: 'تنتظر رداً', en: 'Awaits a reply' }, message: { ar: 'نحتاج التقرير قبل نهاية الحملة يوم 31 ديسمبر. هل يصلنا تلقائياً؟', en: 'We need the report before the campaign ends on 31 December. Does it arrive by itself?' } },
];
export const QUEUE_TYPES: QueueType[] = ['review', 'views', 'appeals', 'flags', 'withdrawals', 'campaigns', 'applicants', 'requests', 'support'];
