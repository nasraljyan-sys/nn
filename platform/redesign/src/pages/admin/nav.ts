/**
 * Navigation of the admin dashboard, and what was waiting when this visit began.
 * store.ts turns it into the open queue that feeds the side navigation, «العمل الآن» and every
 * queue screen. Money is computed with rewardFor(), never typed in.
 */
import type { NavGroup } from '@/shell/PanelShell';
import { campaign, campaigns, clip, clipReward, clips, duhaMore, title, type Campaign, type Clip, type MediaKey, type Pair, type Platform } from '@/data/demo';
import { rewardFor } from '@/data/rules';
import { hoursSince, isOpen, REQUESTS, requestAmount, type Request } from './records';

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

/* ── Campaigns: the shared ones and the client's other three, plus two not funded yet ─────── */
const base = (id: string) => campaign(id);
export const allCampaigns: Campaign[] = [
  ...campaigns, ...duhaMore,
  { ...base('dunes'), id: 'camp', name: { ar: 'مخيم الشتاء', en: 'Winter camp' }, status: 'review', budget: 700000, spent: 0, reserved: 0, views: 0, accepted: 0, submitted: 0, clippers: 0, startsAt: '2027-01-08', endsAt: '2027-02-28' },
  { ...base('orbit'), id: 'extras', name: { ar: 'ملحقات الجهاز', en: 'Handset accessories' }, status: 'draft', budget: 400000, spent: 0, reserved: 0, views: 0, accepted: 0, submitted: 0, clippers: 0, startsAt: '2027-01-20', endsAt: '2027-03-01' },
];
export const findCampaign = (id: string): Campaign => allCampaigns.find((x) => x.id === id) ?? campaign(id);
/** No money was received for it yet: a request, or a draft. */
export const unfunded = (x: Campaign) => x.status === 'review' || x.status === 'draft';
export const SETTLED_AT: Record<string, string> = { khobar: '2026-11-12' };
/** Share of the rewards budget that is spent or held, 0 to 100. */
export const usedShare = (x: Campaign) => (x.budget ? ((x.spent + x.reserved) / x.budget) * 100 : 0);
export const leftOf = (x: Campaign) => (x.status === 'settled' || unfunded(x) ? 0 : x.budget - x.spent - x.reserved);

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
    x.id === 'c20' ? { ...x, opinion: { v: 'like', note: { ar: 'النتيجة واضحة، وصوت الملعب ممتاز.', en: 'The score is clear and the pitch sound is great.' } } } : x),
  local('r01', 'burger', 'corner', '@sami.demo', 'tiktok', 22600, '2026-12-21', 28, {
    rounds: [{ at: '2026-12-22', code: 'F2', text: { ar: 'إفصاح الإعلان ناقص', en: 'Ad disclosure missing' }, note: { ar: 'أضف كلمة «إعلان» في أول المقطع، ثم أعد تسليمه.', en: 'Add the word “إعلان” (ad) at the start of the clip, then resubmit.' } }],
  }),
  local('r02', 'phone', 'orbit', '@turki.demo', 'youtube', 6400, '2026-12-23', 20, { opinion: { v: 'dislike', note: { ar: 'نفضّل أن يظهر الجهاز في اليد من البداية.', en: 'We would rather see the handset in hand from the start.' } } }),
  local('r03', 'desert', 'dunes', '@hala.demo', 'instagram', 8900, '2026-12-23', 12),
].sort((a, b) => b.hours - a.hours);
export const heldFor = (x: ReviewClip) => rewardFor(x.reading, campaign(x.campaign));

/* ── Clippers ────────────────────────────────────────────────────────────── */
export type ClipperStatus = 'approved' | 'suspended' | 'applied';
export interface AdminClipper {
  handle: string; city: Pair; joined: string; status: ClipperStatus; platforms: Platform[];
  accepted: number; rejected: number; views: number;
  /** Halalas. due = earned − paid − withdrawing. */
  earned: number; paid: number; withdrawing: number; due: number;
  /** One line per accepted clip. */
  work: { campaign: string; views: number }[];
  /** Applicants only. */
  hours?: number; note?: Pair; samples?: MediaKey[];
}
const RUH: Pair = { ar: 'الرياض', en: 'Riyadh' }, JED: Pair = { ar: 'جدة', en: 'Jeddah' }, DMM: Pair = { ar: 'الدمام', en: 'Dammam' }, MED: Pair = { ar: 'المدينة', en: 'Madinah' }, AHB: Pair = { ar: 'أبها', en: 'Abha' };
type Row = [handle: string, city: Pair, joined: string, platforms: Platform[], rejected: number, work?: Record<string, number[]>, status?: ClipperStatus];
/** Thousands of approved views per accepted clip. With the shared clips they add up to each campaign's totals, and so do the rejections. */
const rows: Row[] = [
  ['@rayan.demo', RUH, '2026-11-18', ['tiktok', 'instagram', 'youtube'], 1],
  ['@layan.demo', JED, '2026-11-19', ['instagram', 'tiktok'], 1],
  ['@majed.demo', RUH, '2026-11-19', ['youtube', 'tiktok', 'instagram'], 0],
  ['@noura.demo', DMM, '2026-11-22', ['tiktok', 'instagram'], 1],
  ['@sami.demo', JED, '2026-11-20', ['youtube', 'tiktok'], 2],
  ['@turki.demo', RUH, '2026-09-27', ['tiktok', 'youtube'], 4, { khobar: [48, 31], duha: [6, 6], league: [15, 23, 28, 27, 20], corner: [22, 21, 12], orbit: [17, 24] }],
  ['@khalid.demo', MED, '2026-09-28', ['youtube', 'instagram'], 2, { khobar: [42], duha: [6, 6, 6], league: [16, 27, 18], dunes: [25, 24, 25], orbit: [22, 12] }],
  ['@yazan.demo', DMM, '2026-09-26', ['tiktok', 'instagram'], 5, { khobar: [55, 27], duha: [6, 6], league: [28], corner: [44, 12, 33, 27] }],
  ['@reema.demo', RUH, '2026-09-27', ['tiktok', 'instagram'], 2, { khobar: [38, 36], duha: [6, 6, 6], summer: [33, 27, 30], corner: [32, 16] }],
  ['@hala.demo', AHB, '2026-12-02', ['instagram'], 1, { duha: [16, 6], summer: [35, 34, 17], dunes: [25, 21] }],
  ['@lama.demo', JED, '2026-09-29', ['instagram', 'tiktok'], 4, { khobar: [44, 29], duha: [6, 6, 6], summer: [21, 26], corner: [22, 20, 13, 15] }],
  ['@mishal.demo', RUH, '2026-10-01', ['tiktok', 'youtube'], 2, { khobar: [33], duha: [6, 6, 6, 6], league: [26, 28, 29], dunes: [31] }],
  ['@badr.demo', DMM, '2026-10-02', ['tiktok'], 7, { khobar: [24], duha: [6, 6], league: [24, 21, 20], corner: [14] }, 'suspended'],
  ['@dana.demo', MED, '2026-10-04', ['instagram'], 0, { khobar: [28], duha: [6], summer: [26], corner: [28] }],
  ['@omar.demo', RUH, '2026-10-03', ['tiktok'], 3, { khobar: [39, 22], duha: [6, 6], league: [18], corner: [13, 16] }],
  ['@joud.demo', JED, '2026-12-08', ['instagram'], 0, { summer: [11], corner: [17, 14] }],
  ['@salem.demo', AHB, '2026-12-10', ['youtube'], 2, { duha: [6], league: [20], orbit: [14] }],
  ['@shahad.demo', RUH, '2026-12-11', ['tiktok'], 1, { duha: [6], league: [15], corner: [13] }],
];
const asked = (handle: string, which: (r: Request) => boolean) => REQUESTS.filter((r) => r.handle === handle && which(r)).reduce((s, r) => s + requestAmount(r), 0);
export const clippers: AdminClipper[] = rows.map(([handle, city, joined, platforms, rejected, work, status = 'approved']) => {
  const list = work
    ? Object.entries(work).flatMap(([camp, k]) => k.map((v) => ({ campaign: camp, views: v * 1000, reward: rewardFor(v * 1000, findCampaign(camp)).total })))
    : clips.filter((x) => x.handle === handle && x.status === 'approved').map((x) => ({ campaign: x.campaign, views: x.views, reward: clipReward(x).total }));
  const earned = list.reduce((s, x) => s + x.reward, 0);
  const paid = asked(handle, (r) => r.stage === 'paid'), withdrawing = asked(handle, isOpen);
  return { handle, city, joined, platforms, status, rejected, paid, withdrawing, accepted: list.length, views: list.reduce((s, x) => s + x.views, 0), earned, due: earned - paid - withdrawing, work: list.map((x) => ({ campaign: x.campaign, views: x.views })) };
});
const applicant = (handle: string, city: Pair, joined: string, platforms: Platform[], hours: number, samples: MediaKey[], note: Pair): AdminClipper =>
  ({ handle, city, joined, status: 'applied', platforms, accepted: 0, rejected: 0, views: 0, earned: 0, paid: 0, withdrawing: 0, due: 0, work: [], hours, samples, note });
export const applicants: AdminClipper[] = [
  applicant('@hadeel.demo', JED, '2026-12-22', ['tiktok', 'instagram'], 40, ['p03', 'p07', 'coffee'], { ar: 'أقصّ حلقات بودكاست منذ سنتين، وأكتب الترجمة بنفسي.', en: 'I have cut podcast episodes for two years, and write the captions myself.' }),
  applicant('@nawaf.demo', RUH, '2026-12-23', ['youtube'], 22, ['football', 'phone'], { ar: 'تركيزي على الرياضة والتقنية.', en: 'I focus on sport and tech.' }),
  applicant('@ghada.demo', DMM, '2026-12-24', ['instagram', 'tiktok'], 8, ['burger', 'coffee'], { ar: 'أصوّر وأقصّ مقاطع المطاعم في الشرقية.', en: 'I film and cut restaurant clips in the Eastern Province.' }),
];

/* ── Appeals still open, the same ones Appeals.tsx lists ─────────────────── */
export const openAppeals: { id: string; clip?: string; media: MediaKey; campaign: string; handle: string; hours: number; against: Pair }[] = [
  { id: 'a1', clip: 'c16', media: 'p06', campaign: 'duha', handle: '@sami.demo', hours: 52, against: { ar: 'رفض: المعنى تغيّر', en: 'Rejected: meaning changed' } },
  { id: 'a2', media: 'burger', campaign: 'corner', handle: '@yazan.demo', hours: 11, against: { ar: 'رفض: جودة دون الحد', en: 'Rejected: below quality' } },
];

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
  /** The campaign it is about: a view reading, or a campaign that awaits an answer. */
  camp?: string;
  /** View readings only. Readings from a platform are approved by the system (BR-4.3), so only two kinds wait here: entered by hand, or held by an open flag. */
  reading?: { now: number; next: number; source: 'platform' | 'manual'; heldBy?: string };
  message?: Pair;
}
/** Entered by hand by Sara with a proof, so somebody else checks it. */
const byHand = (id: string, clipId: string, next: number, hours: number): QueueItem => {
  const x = clip(clipId);
  return { id, type: 'views', clip: clipId, camp: x.campaign, title: x.title, who: x.handle, hours, media: x.media, why: { ar: 'مشاهدة، أُدخلت يدوياً', en: 'views, entered by hand' }, reading: { now: x.views, next, source: 'manual' } };
};
export const waiting: QueueItem[] = [
  ...reviewClips.map((x): QueueItem => {
    const r = heldFor(x);
    return { id: x.id, type: 'review', title: x.title, who: x.handle, hours: x.hours, media: x.media, ...(r.belowMin ? { why: { ar: 'مشاهداته دون الحد الأدنى', en: 'Below the minimum views' } } : { why: x.rounds.length ? { ar: 'بعد تعديل، محجوز له', en: 'Resubmitted, held' } : { ar: 'محجوز له', en: 'Held for it' }, amount: r.total }) };
  }),
  byHand('v1', 'c07', 79600, 19), byHand('v2', 'c22', 163200, 5), byHand('v3', 'c11', 41500, 4),
  { id: 'v4', type: 'views', camp: 'corner', title: title('burger'), who: '@yazan.demo', media: 'burger', hours: 6, why: { ar: 'مشاهدة، يوقفها بلاغ', en: 'views, held by a flag' }, reading: { now: 44000, next: 132000, source: 'platform', heldBy: 'f2' } },
  ...openAppeals.map((x): QueueItem => ({ id: x.id, type: 'appeals', title: title(x.media), who: x.handle, hours: x.hours, media: x.media, why: x.against })),
  { id: 'f1', type: 'flags', clip: 'c19', title: title('football'), who: '@sami.demo', media: 'football', hours: 17, why: { ar: 'يوقف سحبه حتى يُحسم', en: 'Holds up a withdrawal' }, message: { ar: 'فتحه النظام: المشاهدات نقصت بين قراءتين، من 187,000 إلى 184,700.', en: 'Opened by the system: views fell between two readings, from 187,000 to 184,700.' } },
  { id: 'f2', type: 'flags', title: title('burger'), who: '@yazan.demo', media: 'burger', hours: 6, why: { ar: 'قفزت المشاهدات 3 أضعاف', en: 'Views tripled in six hours' }, message: { ar: 'فتحه النظام: 44,000 مشاهدة عند 02:30، ثم 132,000 عند 08:30. القراءة الثانية موقوفة حتى يُحسم البلاغ.', en: 'Opened by the system: 44,000 views at 02:30, then 132,000 at 08:30. The second reading waits until this flag is settled.' } },
  { id: 'm1', type: 'campaigns', camp: 'camp', title: { ar: 'مخيم الشتاء', en: 'Winter camp' }, who: { ar: 'مسار للرحلات', en: 'Masar Trips' }, media: 'desert', hours: 21, why: { ar: 'تنتظر الشروط والاعتماد', en: 'Awaits terms and approval' } },
  { id: 'm3', type: 'campaigns', camp: 'eid', title: { ar: 'هدايا العيد', en: 'Eid gifts' }, who: { ar: 'قهوة الضحى', en: 'Duha Coffee' }, media: 'p05', hours: 45, why: { ar: 'تنتظر الشروط والاعتماد', en: 'Awaits terms and approval' } },
  { id: 'm2', type: 'campaigns', camp: 'league', title: { ar: 'أهداف دوري الحي', en: 'Neighbourhood league goals' }, who: { ar: 'ملاعب الحي', en: 'Hayy Pitches' }, media: 'football', hours: 5, why: { ar: 'طلب العميل إيقافها مؤقتاً', en: 'The client asked to pause it' } },
  ...applicants.map((x): QueueItem => ({ id: `j${x.handle}`, type: 'applicants', title: { ar: 'طلب انضمام', en: 'Application to join' }, who: x.handle, media: x.samples![0]!, hours: x.hours!, why: { ar: x.samples!.length === 2 ? 'نموذجان من عمله' : `${x.samples!.length} نماذج من عمله`, en: `${x.samples!.length} samples of work` } })),
  { id: 'q1', type: 'requests', title: { ar: 'طلب حملة من الموقع', en: 'Campaign request from the site' }, who: { ar: 'مخبز الحارة', en: 'Hara Bakery' }, hours: 26, why: { ar: 'أول تواصل، بلا رد', en: 'First contact, no reply yet' }, message: { ar: 'عندنا 4 حلقات عن الخَبز ونبغى مقاطع قصيرة منها. كم تحتاجون وقت للبداية؟', en: 'We have 4 episodes about baking and want short clips from them. How long before we can start?' } },
  { id: 'q2', type: 'requests', title: { ar: 'طلب حملة من الموقع', en: 'Campaign request from the site' }, who: { ar: 'بودكاست على مهل', en: 'Slowly Podcast' }, hours: 3, why: { ar: 'أول تواصل، بلا رد', en: 'First contact, no reply yet' }, message: { ar: 'نسجّل حلقة كل أسبوع، ونبحث عن من يقصّها وينشرها.', en: 'We record an episode a week and need someone to cut and post it.' } },
  { id: 's1', type: 'support', title: { ar: 'متى تصل المشاهدات الجديدة؟', en: 'When do new views arrive?' }, who: '@noura.demo', hours: 6, why: { ar: 'تنتظر رداً', en: 'Awaits a reply' }, message: { ar: 'مقطعي وصل 163 ألف مشاهدة على تيك توك، والرقم عندي ما تغيّر.', en: 'My clip reached 163K views on TikTok, but the figure here has not moved.' } },
  { id: 's2', type: 'support', title: { ar: 'سؤال عن تقرير الأسبوع', en: 'About this week’s report' }, who: { ar: 'برجر الزاوية', en: 'Corner Burger' }, hours: 2, why: { ar: 'تنتظر رداً', en: 'Awaits a reply' }, message: { ar: 'نحتاج التقرير قبل نهاية الحملة يوم 31 ديسمبر. هل يصلنا تلقائياً؟', en: 'We need the report before the campaign ends on 31 December. Does it arrive by itself?' } },
];
/** Open requests join the queue from their own rows, so a payment moves them everywhere at once. */
export const requestItem = (r: Request): QueueItem => ({
  id: r.id, type: 'withdrawals', who: r.handle, hours: hoursSince(r.at), amount: requestAmount(r),
  ...(r.stage === 'approve' ? { title: { ar: `طلب سحب ${r.id}`, en: `Withdrawal ${r.id}` }, why: { ar: 'ينتظر الاعتماد', en: 'Awaits approval' } } : { title: { ar: `دفع السحب ${r.id}`, en: `Pay ${r.id}` }, why: { ar: 'ينتظر الدفع', en: 'Awaits payment' } }),
});
export const QUEUE_TYPES: QueueType[] = ['review', 'views', 'appeals', 'flags', 'withdrawals', 'campaigns', 'applicants', 'requests', 'support'];
