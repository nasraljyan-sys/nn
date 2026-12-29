/**
 * Demo world of the preview. Everything here is invented and every screen says so.
 * The podcast campaign keeps the platform's own demo figures (platform/lib/demo.ts):
 * 38 of 51 clips accepted, 1,284,000 approved views, 6,420.00 of 10,000.00 SAR spent.
 * Rewards are always computed with rewardFor(), never typed in.
 */
import { rewardFor, type Terms } from './rules';

export interface Pair { ar: string; en: string }
export type Platform = 'tiktok' | 'instagram' | 'youtube';
export type Category = 'podcast' | 'food' | 'sport' | 'travel' | 'tech';
export type ClipStatus = 'approved' | 'review' | 'changes' | 'rejected';
export type CampaignStatus = 'active' | 'paused' | 'review' | 'draft' | 'settled';
/** A file in public/media: <key>.mp4 with captions and sound, <key>.jpg poster. */
export type MediaKey =
  | 'p01' | 'p02' | 'p03' | 'p04' | 'p05' | 'p06' | 'p07' | 'p08' | 'p09' | 'p10' | 'p11' | 'p12'
  | 'coffee' | 'football' | 'burger' | 'desert' | 'phone';

export const CATEGORY: Record<Category, Pair> = {
  podcast: { ar: 'بودكاست', en: 'Podcast' },
  food: { ar: 'مطاعم وقهوة', en: 'Food and coffee' },
  sport: { ar: 'رياضة', en: 'Sport' },
  travel: { ar: 'سفر وسيارات', en: 'Travel and cars' },
  tech: { ar: 'تقنية', en: 'Tech' },
};
export const PLATFORM: Record<Platform, Pair & { format: Pair }> = {
  tiktok: { ar: 'تيك توك', en: 'TikTok', format: { ar: 'تيك توك', en: 'TikTok' } },
  instagram: { ar: 'إنستغرام', en: 'Instagram', format: { ar: 'ريلز', en: 'Reels' } },
  youtube: { ar: 'يوتيوب', en: 'YouTube', format: { ar: 'شورتس', en: 'Shorts' } },
};

export interface Campaign extends Terms {
  id: string;
  name: Pair;
  client: Pair;
  category: Category;
  media: MediaKey;
  status: CampaignStatus;
  /** Rewards budget in halalas. Clients and the agency see it. Clippers only ever see a percentage. */
  budget: number;
  spent: number;
  /** Exactly what the clips under review could earn (BR-5.4). */
  reserved: number;
  views: number;
  accepted: number;
  submitted: number;
  clippers: number;
  platforms: Platform[];
  startsAt: string;
  endsAt: string;
  brief: Pair;
  must: Pair[];
  never: Pair[];
  clipLength: Pair;
}

const c = (x: Campaign) => x;
export const campaigns: Campaign[] = [
  c({
    id: 'duha', name: { ar: 'بودكاست الضحى، الموسم 2', en: 'Duha Podcast, season 2' }, client: { ar: 'قهوة الضحى', en: 'Duha Coffee' },
    category: 'podcast', media: 'p01', status: 'active', model: 'cpm', rate: 500, fixed: 0, minViews: 5000, clipCap: 150000,
    budget: 1000000, spent: 642000, reserved: 12250, views: 1284000, accepted: 38, submitted: 51, clippers: 17,
    platforms: ['tiktok', 'instagram', 'youtube'], startsAt: '2026-11-22', endsAt: '2027-01-15',
    brief: { ar: 'حوارات قصيرة مع أصحاب مشاريع صغيرة عن البداية والخسارة والتسعير. نريد اللحظة التي يتوقف عندها المشاهد، كاملة المعنى ومن دون سياق ناقص.', en: 'Short conversations with small-business owners about starting out, losing money and setting prices. We want the moment that makes someone stop, complete in meaning, with no missing context.' },
    must: [
      { ar: 'اذكر اسم البودكاست في الوصف', en: 'Name the podcast in the caption' },
      { ar: 'أضف وسم ‎#بودكاست_الضحى', en: 'Add the tag #بودكاست_الضحى' },
      { ar: 'أظهر عبارة «إعلان» بوضوح', en: 'Show the word “إعلان” (ad) clearly' },
    ],
    never: [
      { ar: 'لا تغيّر معنى كلام الضيف', en: 'Do not change what the guest means' },
      { ar: 'لا تستخدم موسيقى محفوظة الحقوق', en: 'Do not use copyrighted music' },
    ],
    clipLength: { ar: 'من 15 إلى 45 ثانية', en: '15 to 45 seconds' },
  }),
  c({
    id: 'summer', name: { ar: 'وصفات الصيف الباردة', en: 'Cold summer recipes' }, client: { ar: 'قهوة الضحى', en: 'Duha Coffee' },
    category: 'food', media: 'coffee', status: 'active', model: 'hybrid', rate: 500, fixed: 2000, minViews: 3000, clipCap: 100000,
    budget: 600000, spent: 198500, reserved: 7600, views: 353000, accepted: 11, submitted: 16, clippers: 8,
    platforms: ['tiktok', 'instagram'], startsAt: '2026-12-01', endsAt: '2027-01-31',
    brief: { ar: 'وصفة باردة واحدة في كل مقطع، من أول صبّة إلى أول رشفة.', en: 'One cold recipe per clip, from the first pour to the first sip.' },
    must: [{ ar: 'أظهر الكوب قبل أول ثانيتين', en: 'Show the cup within the first two seconds' }, { ar: 'اكتب المقادير على الشاشة', en: 'Put the measurements on screen' }],
    never: [{ ar: 'لا تعرض منتجاً منافساً', en: 'Do not show a competing product' }],
    clipLength: { ar: 'من 12 إلى 30 ثانية', en: '12 to 30 seconds' },
  }),
  c({
    id: 'league', name: { ar: 'أهداف دوري الحي', en: 'Neighbourhood league goals' }, client: { ar: 'ملاعب الحي', en: 'Hayy Pitches' },
    category: 'sport', media: 'football', status: 'active', model: 'cpm', rate: 400, fixed: 0, minViews: 10000, clipCap: 120000,
    budget: 800000, spent: 236000, reserved: 10920, views: 590000, accepted: 19, submitted: 27, clippers: 12,
    platforms: ['tiktok', 'instagram', 'youtube'], startsAt: '2026-12-05', endsAt: '2027-02-10',
    brief: { ar: 'لقطة هدف واحدة في كل مقطع، مع الدقيقة ونتيجة المباراة.', en: 'One goal per clip, with the minute and the score.' },
    must: [{ ar: 'اكتب نتيجة المباراة', en: 'Show the score' }, { ar: 'أبقِ صوت الملعب', en: 'Keep the pitch sound' }],
    never: [{ ar: 'لا تُظهر وجوه الجمهور القاصر', en: 'Do not show the faces of minors in the crowd' }],
    clipLength: { ar: 'من 10 إلى 25 ثانية', en: '10 to 25 seconds' },
  }),
  c({
    id: 'dunes', name: { ar: 'طريق الكثبان', en: 'The dune road' }, client: { ar: 'مسار للرحلات', en: 'Masar Trips' },
    category: 'travel', media: 'desert', status: 'active', model: 'cpm', rate: 650, fixed: 0, minViews: 5000, clipCap: 200000,
    budget: 1200000, spent: 169000, reserved: 5785, views: 260000, accepted: 7, submitted: 9, clippers: 5,
    platforms: ['instagram', 'youtube'], startsAt: '2026-12-12', endsAt: '2027-02-28',
    brief: { ar: 'مشاهد القيادة على الرمل ساعة الغروب، بلا تعليق صوتي.', en: 'Driving on sand at sunset, with no voice-over.' },
    must: [{ ar: 'اذكر موقع الرحلة في الوصف', en: 'Name the location in the caption' }],
    never: [{ ar: 'لا تعرض قيادة خطرة', en: 'Do not show dangerous driving' }],
    clipLength: { ar: 'من 15 إلى 40 ثانية', en: '15 to 40 seconds' },
  }),
  c({
    id: 'corner', name: { ar: 'افتتاح فرع الدمام', en: 'Dammam branch opening' }, client: { ar: 'برجر الزاوية', en: 'Corner Burger' },
    category: 'food', media: 'burger', status: 'active', model: 'cpm', rate: 700, fixed: 0, minViews: 5000, clipCap: 140000,
    budget: 500000, spent: 392000, reserved: 26880, views: 560000, accepted: 21, submitted: 30, clippers: 14,
    platforms: ['tiktok', 'instagram'], startsAt: '2026-11-28', endsAt: '2026-12-31',
    brief: { ar: 'تجربة أول زيارة: المكان، والطلب، وأول قضمة.', en: 'A first visit: the place, the order and the first bite.' },
    must: [{ ar: 'اذكر حي الفرع', en: 'Name the branch’s district' }, { ar: 'أظهر عبارة «إعلان» بوضوح', en: 'Show the word “إعلان” (ad) clearly' }],
    never: [{ ar: 'لا تذكر سعراً غير المكتوب في التعليمات', en: 'Do not quote a price that is not in the brief' }],
    clipLength: { ar: 'من 12 إلى 35 ثانية', en: '12 to 35 seconds' },
  }),
  c({
    id: 'orbit', name: { ar: 'أول نظرة على الجهاز', en: 'First look at the handset' }, client: { ar: 'ركن التقنية', en: 'Tech Corner' },
    category: 'tech', media: 'phone', status: 'active', model: 'cpm', rate: 550, fixed: 0, minViews: 8000, clipCap: 160000,
    budget: 900000, spent: 88000, reserved: 0, views: 160000, accepted: 6, submitted: 11, clippers: 6,
    platforms: ['tiktok', 'youtube'], startsAt: '2026-12-15', endsAt: '2027-02-05',
    brief: { ar: 'ميزة واحدة في كل مقطع، بتجربة حقيقية لا بقراءة المواصفات.', en: 'One feature per clip, tried for real rather than read from the spec sheet.' },
    must: [{ ar: 'أظهر الجهاز في اليد', en: 'Show the handset in hand' }],
    never: [{ ar: 'لا تقارن بجهاز آخر بالاسم', en: 'Do not name another handset' }],
    clipLength: { ar: 'من 20 إلى 45 ثانية', en: '20 to 45 seconds' },
  }),
];
export const campaign = (id: string): Campaign => campaigns.find((x) => x.id === id) ?? campaigns[0]!;

export interface Clip {
  id: string;
  media: MediaKey;
  title: Pair;
  campaign: string;
  handle: string;
  platform: Platform;
  status: ClipStatus;
  /** Highest approved reading. 0 while the clip is under review. */
  views: number;
  /** Latest reading that nobody has approved yet. */
  reading?: number;
  source: 'platform' | 'manual';
  postedAt: string;
  /** Hours since submission, for queues. */
  waitingHours?: number;
  opinion?: 'like' | 'dislike';
  reason?: { code: string; text: Pair; note: Pair };
}
const T: Record<string, Pair> = {
  p01: { ar: 'أول كوب بعته كان بخسارة', en: 'The first cup I sold lost money' },
  p02: { ar: 'لا تفتح محل قبل ما تحسب الإيجار', en: 'Don’t open before you work out the rent' },
  p03: { ar: 'مين يقرر السعر؟ أنت ولا الزبون؟', en: 'Who sets the price, you or the customer?' },
  p04: { ar: 'غلطة كلّفتنا سنة كاملة', en: 'The mistake that cost us a year' },
  p05: { ar: 'الزبون يرجع عشان التجربة', en: 'People come back for the experience' },
  p06: { ar: 'القهوة سهلة، الإدارة أصعب', en: 'Coffee is easy, running it is harder' },
  p07: { ar: 'اسأل نفسك: ليش يختارونك؟', en: 'Ask yourself: why do they choose you?' },
  p08: { ar: 'وش أول شيء تغيّره اليوم؟', en: 'What would you change first today?' },
  p09: { ar: 'موظف واحد ممتاز يغيّر المحل', en: 'One great hire changes the shop' },
  p10: { ar: 'جرّبنا 11 وصفة واخترنا وحدة', en: 'We tried 11 recipes and kept one' },
  p11: { ar: 'فرع ثاني ولا جودة أعلى؟', en: 'A second branch, or better quality?' },
  p12: { ar: 'نصيحة أخيرة قبل ما تبدأ', en: 'One last tip before you start' },
  coffee: { ar: 'صبّة وحدة تكفي', en: 'One pour is enough' },
  football: { ar: 'هدف الدقيقة الأخيرة', en: 'A last-minute goal' },
  burger: { ar: 'طبقة طبقة', en: 'Layer by layer' },
  desert: { ar: 'طريق ما له نهاية', en: 'A road with no end' },
  phone: { ar: 'أول نظرة على الجهاز', en: 'First look at the handset' },
};
export const title = (m: MediaKey): Pair => T[m]!;

type Seed = [id: string, media: MediaKey, campaign: string, handle: string, platform: Platform, status: ClipStatus, views: number, source: Clip['source'], postedAt: string, extra?: Partial<Clip>];
const seeds: Seed[] = [
  ['c01', 'p01', 'duha', '@rayan.demo', 'tiktok', 'approved', 212000, 'platform', '2026-12-02', { opinion: 'like' }],
  ['c02', 'p02', 'duha', '@layan.demo', 'instagram', 'approved', 164000, 'platform', '2026-12-04', { opinion: 'like' }],
  ['c03', 'p03', 'duha', '@majed.demo', 'youtube', 'approved', 141000, 'platform', '2026-12-05'],
  ['c04', 'p04', 'duha', '@rayan.demo', 'tiktok', 'approved', 118000, 'manual', '2026-12-07'],
  ['c05', 'p05', 'duha', '@noura.demo', 'tiktok', 'approved', 97000, 'platform', '2026-12-08'],
  ['c06', 'p06', 'duha', '@sami.demo', 'youtube', 'approved', 88000, 'platform', '2026-12-09'],
  ['c07', 'p07', 'duha', '@layan.demo', 'instagram', 'approved', 74000, 'manual', '2026-12-11', { opinion: 'dislike' }],
  ['c08', 'p08', 'duha', '@rayan.demo', 'instagram', 'approved', 61000, 'platform', '2026-12-13'],
  ['c09', 'p09', 'duha', '@majed.demo', 'tiktok', 'approved', 52000, 'platform', '2026-12-14'],
  ['c10', 'p10', 'duha', '@noura.demo', 'instagram', 'approved', 44000, 'platform', '2026-12-16'],
  ['c11', 'p11', 'duha', '@sami.demo', 'tiktok', 'approved', 38000, 'manual', '2026-12-15'],
  ['c12', 'p12', 'duha', '@rayan.demo', 'youtube', 'approved', 29000, 'platform', '2026-12-18'],
  ['c13', 'p04', 'duha', '@layan.demo', 'tiktok', 'review', 0, 'platform', '2026-12-23', { reading: 18400, waitingHours: 26 }],
  ['c14', 'p08', 'duha', '@noura.demo', 'instagram', 'review', 0, 'platform', '2026-12-24', { reading: 6100, waitingHours: 7 }],
  ['c15', 'p02', 'duha', '@rayan.demo', 'instagram', 'changes', 0, 'platform', '2026-12-22', { reading: 9300, reason: { code: 'F1', text: { ar: 'الوصف أو الوسم ناقص', en: 'Caption or tag missing' }, note: { ar: 'أضف وسم البودكاست في الوصف ثم أعد التسليم.', en: 'Add the podcast tag to the caption, then resubmit.' } } }],
  ['c16', 'p06', 'duha', '@sami.demo', 'tiktok', 'rejected', 0, 'platform', '2026-12-20', { reading: 3100, reason: { code: 'R2', text: { ar: 'المعنى تغيّر أو العنوان مضلل', en: 'Meaning changed or misleading title' }, note: { ar: 'القصّ حذف جواب الضيف، فصار المعنى عكس ما قاله.', en: 'The cut drops the guest’s answer, so it now says the opposite.' } } }],
  ['c17', 'coffee', 'summer', '@layan.demo', 'instagram', 'approved', 93000, 'platform', '2026-12-10', { opinion: 'like' }],
  ['c18', 'coffee', 'summer', '@noura.demo', 'tiktok', 'review', 0, 'platform', '2026-12-24', { reading: 11200, waitingHours: 3 }],
  ['c19', 'football', 'league', '@sami.demo', 'tiktok', 'approved', 187000, 'platform', '2026-12-13'],
  ['c20', 'football', 'league', '@rayan.demo', 'youtube', 'review', 0, 'platform', '2026-12-23', { reading: 27300, waitingHours: 31 }],
  ['c21', 'desert', 'dunes', '@majed.demo', 'instagram', 'approved', 109000, 'platform', '2026-12-17'],
  ['c22', 'burger', 'corner', '@noura.demo', 'tiktok', 'approved', 156000, 'platform', '2026-12-06', { opinion: 'like' }],
  ['c23', 'burger', 'corner', '@rayan.demo', 'instagram', 'review', 0, 'manual', '2026-12-24', { reading: 15800, waitingHours: 5 }],
  ['c24', 'phone', 'orbit', '@majed.demo', 'youtube', 'approved', 71000, 'platform', '2026-12-16'],
];
export const clips: Clip[] = seeds.map(([id, media, camp, handle, platform, status, views, source, postedAt, extra]) => ({
  id, media, title: title(media), campaign: camp, handle, platform, status, views, source, postedAt, ...extra,
}));
export const clip = (id: string): Clip => clips.find((x) => x.id === id) ?? clips[0]!;
export const clipReward = (x: Clip) => rewardFor(x.views, campaign(x.campaign));
export const duhaTop = clips.filter((x) => x.campaign === 'duha' && x.status === 'approved');

/** Approved views per day for the podcast campaign, oldest first. Sums to its 1,284,000 views. */
export const duhaDaily: { day: string; tiktok: number; instagram: number; youtube: number }[] = (() => {
  const shape = [6, 9, 14, 22, 31, 38, 35, 41, 52, 58, 49, 55, 63, 71, 66, 60, 74, 82, 77, 69, 64, 58, 52, 38];
  const total = shape.reduce((a, b) => a + b, 0);
  let left = 1284000;
  return shape.map((s, i) => {
    const v = i === shape.length - 1 ? left : Math.round((1284000 * s) / total / 100) * 100;
    left -= v;
    const tk = Math.round((v * (0.5 + 0.06 * Math.sin(i / 2))) / 100) * 100;
    const ig = Math.round((v * (0.29 + 0.05 * Math.cos(i / 3))) / 100) * 100;
    const d = new Date(Date.UTC(2026, 11, 1 + i));
    return { day: d.toISOString().slice(0, 10), tiktok: tk, instagram: ig, youtube: v - tk - ig };
  });
})();

/** A clip's own approved readings over time, for the small trend beside it. Each clip grows its own way. */
export function readings(x: Clip): number[] {
  const end = x.views || x.reading || 0;
  if (x.id === 'c01') return [0, 61000, 118000, 160000, 160000, 171000, 198000, end]; // its second reading added 52,000
  const seed = [...x.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7);
  const mid = 1.5 + (seed % 5), steep = 0.7 + (seed % 3) * 0.45; // when it took off, and how sharply
  const s = (i: number) => 1 / (1 + Math.exp(-steep * (i - mid)));
  return Array.from({ length: 8 }, (_, i) => Math.round((end * (s(i) - s(0))) / (s(7) - s(0))));
}
/** When a clip's latest approved reading was taken (BR-4.6: a count is shown with its source and its time). */
/* Each date leaves the three-day hold behind it before the withdrawal that paid it. */
const READ_AT: Record<string, string> = {
  c01: '2026-12-23T18:00', c02: '2026-12-19T18:00', c03: '2026-12-19T18:00', c04: '2026-12-14T16:10', c05: '2026-12-16T18:00', c06: '2026-12-12T15:00', c07: '2026-12-14T09:20',
  c08: '2026-12-20T10:45', c09: '2026-12-18T18:00', c10: '2026-12-17T09:00', c11: '2026-12-16T13:20', c12: '2026-12-24T11:30', c17: '2026-12-13T18:00', c19: '2026-12-19T16:05',
  c21: '2026-12-20T19:25', c22: '2026-12-20T18:00', c24: '2026-12-18T18:00',
};
export const readAt = (x: Clip): string => READ_AT[x.id] ?? (x.source === 'manual' ? '2026-12-21T13:20' : '2026-12-24T06:00');
/** The latest reading in a campaign, for its totals. */
export const LAST_READ = '2026-12-24T11:30';
/** «24 ديسمبر 11:30» */
export function formatStamp(iso: string, lang: 'ar' | 'en'): string { return `${formatDay(iso.slice(0, 10), lang)} ${iso.slice(11, 16)}`; }

/** Months are Gregorian in both languages (design system). */
export function formatDay(iso: string, lang: 'ar' | 'en', withYear = false): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
}

/** The long episode the clips are cut from. Seconds. */
export const episode = {
  title: { ar: 'بودكاست الضحى: الحلقة 14', en: 'Duha Podcast: episode 14' } as Pair,
  length: 4360,
  cuts: [
    { clip: 'c12', from: 262, to: 291 },
    { clip: 'c09', from: 758, to: 792 },
    { clip: 'c07', from: 1204, to: 1238 },
    { clip: 'c05', from: 1720, to: 1751 },
    { clip: 'c04', from: 2331, to: 2369 },
    { clip: 'c02', from: 3010, to: 3042 },
    { clip: 'c01', from: 3785, to: 3822 },
  ],
};
export function timecode(s: number): string {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(x).padStart(2, '0')}`;
}

/**
 * Duha Coffee's other campaigns: one the agency is reading, one unfinished request, one settled.
 * The client's screens and the agency's screens list the same ones.
 */
const duhaBase = { client: { ar: 'قهوة الضحى', en: 'Duha Coffee' }, category: 'food', model: 'cpm', rate: 500, fixed: 0, minViews: 5000, clipCap: 100000, spent: 0, reserved: 0, views: 0, accepted: 0, submitted: 0, clippers: 0, brief: { ar: '', en: '' }, must: [], never: [], clipLength: { ar: '', en: '' } } as const;
export const duhaMore: Campaign[] = [
  { ...duhaBase, must: [], never: [], id: 'eid', name: { ar: 'هدايا العيد', en: 'Eid gifts' }, media: 'p05', status: 'review', budget: 400000, platforms: ['instagram', 'tiktok'], startsAt: '2027-02-20', endsAt: '2027-03-15' },
  { ...duhaBase, must: [], never: [], id: 'winter', name: { ar: 'قائمة الشتاء', en: 'Winter menu' }, media: 'coffee', status: 'draft', budget: 300000, platforms: ['instagram'], startsAt: '2027-01-10', endsAt: '2027-02-10' },
  { ...duhaBase, must: [], never: [], id: 'khobar', name: { ar: 'افتتاح فرع الخبر', en: 'Khobar branch opening' }, media: 'p06', status: 'settled', budget: 250000, spent: 248000, views: 496000, accepted: 14, submitted: 19, clippers: 9, platforms: ['tiktok', 'instagram'], startsAt: '2026-10-01', endsAt: '2026-10-25' },
];
/** What is left of a settled campaign and still belongs to the client (BR-2.8). */
export const DUHA_REFUNDABLE = 2000;
export const DUHA_SINCE = '2026-09-20';
