/**
 * The invented campaigns and clips the homepage shows. Every place that shows them says «demo data».
 * The podcast campaign keeps the figures of lib/demo.ts:
 * 38 of 51 clips accepted, 1,284,000 approved views, 6,420.00 of 10,000.00 SAR spent.
 * Rewards are always computed with rewardFor(), never typed in.
 */
import type { HomeKey } from './app';
import { rewardFor, type Terms } from './rules';

export type Platform = 'tiktok' | 'instagram' | 'youtube';
export type Category = 'podcast' | 'food' | 'sport' | 'travel' | 'tech';
export type ClipStatus = 'approved' | 'review' | 'changes' | 'rejected';
export type CampaignStatus = 'active' | 'paused' | 'review' | 'draft' | 'settled';
/** A file in public/media: <key>.mp4 with captions and sound, <key>.jpg poster. */
export type MediaKey =
  | 'p01' | 'p02' | 'p03' | 'p04' | 'p05' | 'p06' | 'p07' | 'p08' | 'p09' | 'p10' | 'p11' | 'p12'
  | 'coffee' | 'football' | 'burger' | 'desert' | 'phone';

export const CATEGORY: Record<Category, HomeKey> = {
  podcast: 'demo.podcast',
  food: 'demo.foodCoffee',
  sport: 'demo.sport',
  travel: 'demo.travelCars',
  tech: 'demo.tech',
};
export const PLATFORM: Record<Platform, HomeKey> = {
  tiktok: 'demo.tiktok',
  instagram: 'demo.instagram',
  youtube: 'demo.youtube',
};
/** What each platform calls a short clip. */
export const FORMAT: Record<Platform, HomeKey> = {
  tiktok: 'demo.tiktok',
  instagram: 'demo.reels',
  youtube: 'demo.shorts',
};

export interface Campaign extends Terms {
  id: string;
  name: HomeKey;
  client: HomeKey;
  category: Category;
  media: MediaKey;
  status: CampaignStatus;
  /** Rewards budget in halalas.  */
  budget: number;
  spent: number;
  /** What the clips under review could earn at most (BR-5.4). */
  reserved: number;
  views: number;
  accepted: number;
  submitted: number;
  clippers: number;
  platforms: Platform[];
  startsAt: string;
  endsAt: string;
  brief: HomeKey;
  must: HomeKey[];
  never: HomeKey[];
  clipLength: HomeKey;
}

const c = (x: Campaign) => x;
export const campaigns: Campaign[] = [
  c({
    id: 'duha', name: 'demo.duhaPodcastSeason2', client: 'demo.duhaCoffee',
    category: 'podcast', media: 'p01', status: 'active', model: 'cpm', rate: 500, fixed: 0, minViews: 5000, clipCap: 150000,
    budget: 1000000, spent: 642000, reserved: 12250, views: 1284000, accepted: 38, submitted: 51, clippers: 17,
    platforms: ['tiktok', 'instagram', 'youtube'], startsAt: '2026-11-22', endsAt: '2027-01-15',
    brief: 'demo.shortConversationsSmallBusinessOwners',
    must: [
      'demo.namePodcastCaption',
      'demo.addTag',
      'demo.showWordAdClearly',
    ],
    never: [
      'demo.doNotChangeWhatGuest',
      'demo.doNotUseCopyrightedMusic',
    ],
    clipLength: 'demo.n1545Seconds',
  }),
  c({
    id: 'summer', name: 'demo.coldSummerRecipes', client: 'demo.duhaCoffee',
    category: 'food', media: 'coffee', status: 'active', model: 'hybrid', rate: 500, fixed: 2000, minViews: 3000, clipCap: 100000,
    budget: 600000, spent: 198500, reserved: 7600, views: 353000, accepted: 11, submitted: 16, clippers: 8,
    platforms: ['tiktok', 'instagram'], startsAt: '2026-12-01', endsAt: '2027-01-31',
    brief: 'demo.oneColdRecipePerClip',
    must: ['demo.showCupWithinFirstTwo', 'demo.putMeasurementsScreen'],
    never: ['demo.doNotShowCompetingProduct'],
    clipLength: 'demo.n1230Seconds',
  }),
  c({
    id: 'league', name: 'demo.neighbourhoodLeagueGoals', client: 'demo.hayyPitches',
    category: 'sport', media: 'football', status: 'active', model: 'cpm', rate: 400, fixed: 0, minViews: 10000, clipCap: 120000,
    budget: 800000, spent: 236000, reserved: 10920, views: 590000, accepted: 19, submitted: 27, clippers: 12,
    platforms: ['tiktok', 'instagram', 'youtube'], startsAt: '2026-12-05', endsAt: '2027-02-10',
    brief: 'demo.oneGoalPerClipMinute',
    must: ['demo.showScore', 'demo.keepPitchSound'],
    never: ['demo.doNotShowFacesMinors'],
    clipLength: 'demo.n1025Seconds',
  }),
  c({
    id: 'dunes', name: 'demo.duneRoad', client: 'demo.masarTrips',
    category: 'travel', media: 'desert', status: 'active', model: 'cpm', rate: 650, fixed: 0, minViews: 5000, clipCap: 200000,
    budget: 1200000, spent: 169000, reserved: 5785, views: 260000, accepted: 7, submitted: 9, clippers: 5,
    platforms: ['instagram', 'youtube'], startsAt: '2026-12-12', endsAt: '2027-02-28',
    brief: 'demo.drivingSandSunsetNoVoice',
    must: ['demo.nameLocationCaption'],
    never: ['demo.doNotShowDangerousDriving'],
    clipLength: 'demo.n1540Seconds',
  }),
  c({
    id: 'corner', name: 'demo.dammamBranchOpening', client: 'demo.cornerBurger',
    category: 'food', media: 'burger', status: 'active', model: 'cpm', rate: 700, fixed: 0, minViews: 5000, clipCap: 140000,
    budget: 500000, spent: 392000, reserved: 26880, views: 560000, accepted: 21, submitted: 30, clippers: 14,
    platforms: ['tiktok', 'instagram'], startsAt: '2026-11-28', endsAt: '2026-12-31',
    brief: 'demo.firstVisitPlaceOrderFirst',
    must: ['demo.nameBranchsDistrict', 'demo.showWordAdClearly'],
    never: ['demo.doNotQuotePriceNot'],
    clipLength: 'demo.n1235Seconds',
  }),
  c({
    id: 'orbit', name: 'demo.firstLookHandset', client: 'demo.techCorner',
    category: 'tech', media: 'phone', status: 'active', model: 'cpm', rate: 550, fixed: 0, minViews: 8000, clipCap: 160000,
    budget: 900000, spent: 88000, reserved: 0, views: 160000, accepted: 6, submitted: 11, clippers: 6,
    platforms: ['tiktok', 'youtube'], startsAt: '2026-12-15', endsAt: '2027-02-05',
    brief: 'demo.oneFeaturePerClipTried',
    must: ['demo.showHandsetHand'],
    never: ['demo.doNotNameAnotherHandset'],
    clipLength: 'demo.n2045Seconds',
  }),
];
export const campaign = (id: string): Campaign => campaigns.find((x) => x.id === id) ?? campaigns[0]!;

export interface Clip {
  id: string;
  media: MediaKey;
  title: HomeKey;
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
  reason?: { code: string; text: HomeKey; note: HomeKey };
}
const T: Record<MediaKey, HomeKey> = {
  p01: 'demo.firstCupISoldLost',
  p02: 'demo.dontOpenBeforeWorkOut',
  p03: 'demo.whoSetsPriceCustomer',
  p04: 'demo.mistakeCostUsYear',
  p05: 'demo.peopleComeBackExperience',
  p06: 'demo.coffeeEasyRunningHarder',
  p07: 'demo.askYourselfWhyDoThey',
  p08: 'demo.whatWouldChangeFirstToday',
  p09: 'demo.oneGreatHireChangesShop',
  p10: 'demo.tried11RecipesKeptOne',
  p11: 'demo.secondBranchBetterQuality',
  p12: 'demo.oneLastTipBeforeStart',
  coffee: 'demo.onePourEnough',
  football: 'demo.lastMinuteGoal',
  burger: 'demo.layerLayer',
  desert: 'demo.roadNoEnd',
  phone: 'demo.firstLookHandset',
};
const title = (m: MediaKey): HomeKey => T[m];

type Seed = [id: string, media: MediaKey, campaign: string, handle: string, platform: Platform, status: ClipStatus, views: number, source: Clip['source'], postedAt: string, extra?: Partial<Clip>];
const seeds: Seed[] = [
  ['c01', 'p01', 'duha', '@rayan.demo', 'tiktok', 'approved', 212000, 'platform', '2026-12-02'],
  ['c02', 'p02', 'duha', '@layan.demo', 'instagram', 'approved', 164000, 'platform', '2026-12-04'],
  ['c03', 'p03', 'duha', '@majed.demo', 'youtube', 'approved', 141000, 'platform', '2026-12-05'],
  ['c04', 'p04', 'duha', '@rayan.demo', 'tiktok', 'approved', 118000, 'manual', '2026-12-07'],
  ['c05', 'p05', 'duha', '@noura.demo', 'tiktok', 'approved', 97000, 'platform', '2026-12-08'],
  ['c06', 'p06', 'duha', '@sami.demo', 'youtube', 'approved', 88000, 'platform', '2026-12-09'],
  ['c07', 'p07', 'duha', '@layan.demo', 'instagram', 'approved', 74000, 'manual', '2026-12-11'],
  ['c08', 'p08', 'duha', '@rayan.demo', 'instagram', 'approved', 61000, 'platform', '2026-12-13'],
  ['c09', 'p09', 'duha', '@majed.demo', 'tiktok', 'approved', 52000, 'platform', '2026-12-14'],
  ['c10', 'p10', 'duha', '@noura.demo', 'instagram', 'approved', 44000, 'platform', '2026-12-16'],
  ['c11', 'p11', 'duha', '@sami.demo', 'tiktok', 'approved', 38000, 'manual', '2026-12-15'],
  ['c12', 'p12', 'duha', '@rayan.demo', 'youtube', 'approved', 29000, 'platform', '2026-12-18'],
  ['c13', 'p04', 'duha', '@layan.demo', 'tiktok', 'review', 0, 'platform', '2026-12-23', { reading: 18400 }],
  ['c14', 'p08', 'duha', '@noura.demo', 'instagram', 'review', 0, 'platform', '2026-12-24', { reading: 6100 }],
  ['c15', 'p02', 'duha', '@rayan.demo', 'instagram', 'changes', 0, 'platform', '2026-12-22', { reading: 9300, reason: { code: 'F1', text: 'demo.captionTagMissing', note: 'demo.addPodcastTagCaptionThen' } }],
  ['c16', 'p06', 'duha', '@sami.demo', 'tiktok', 'rejected', 0, 'platform', '2026-12-20', { reading: 3100, reason: { code: 'R2', text: 'demo.meaningChangedMisleadingTitle', note: 'demo.cutDropsGuestsAnswerSo' } }],
  ['c17', 'coffee', 'summer', '@layan.demo', 'instagram', 'approved', 93000, 'platform', '2026-12-10'],
  ['c18', 'coffee', 'summer', '@noura.demo', 'tiktok', 'review', 0, 'platform', '2026-12-24', { reading: 11200 }],
  ['c19', 'football', 'league', '@sami.demo', 'tiktok', 'approved', 187000, 'platform', '2026-12-13'],
  ['c20', 'football', 'league', '@rayan.demo', 'youtube', 'review', 0, 'platform', '2026-12-23', { reading: 27300 }],
  ['c21', 'desert', 'dunes', '@majed.demo', 'instagram', 'approved', 109000, 'platform', '2026-12-17'],
  ['c22', 'burger', 'corner', '@noura.demo', 'tiktok', 'approved', 156000, 'platform', '2026-12-06'],
  ['c23', 'burger', 'corner', '@rayan.demo', 'instagram', 'review', 0, 'manual', '2026-12-24', { reading: 15800 }],
  ['c24', 'phone', 'orbit', '@majed.demo', 'youtube', 'approved', 71000, 'platform', '2026-12-16'],
];
export const clips: Clip[] = seeds.map(([id, media, camp, handle, platform, status, views, source, postedAt, extra]) => ({
  id, media, title: title(media), campaign: camp, handle, platform, status, views, source, postedAt, ...extra,
}));
export const clip = (id: string): Clip => clips.find((x) => x.id === id) ?? clips[0]!;
export const clipReward = (x: Clip) => rewardFor(x.views, campaign(x.campaign));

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
  title: 'demo.duhaPodcastEpisode14' as HomeKey,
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

/** The same client's earlier campaign, finished and settled: the example of a final report. */
export const settledCampaign: Campaign = {
  id: 'khobar', name: 'demo.khobarBranchOpening', client: 'demo.duhaCoffee', category: 'food', media: 'p06', status: 'settled', model: 'cpm', rate: 500, fixed: 0, minViews: 5000, clipCap: 100000,
  budget: 250000, spent: 248000, reserved: 0, views: 496000, accepted: 14, submitted: 19, clippers: 9, platforms: ['tiktok', 'instagram'], startsAt: '2026-10-01', endsAt: '2026-10-25',
  brief: 'demo.firstVisitPlaceOrderFirst', must: [], never: [], clipLength: 'demo.n1235Seconds',
};
