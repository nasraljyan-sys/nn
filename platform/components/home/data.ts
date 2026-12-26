/**
 * The invented campaign that «how it works» follows from its brief to its report. Every place that
 * shows it says «demo data». (The nine campaigns of the marketplace are in content/demo-campaigns.ts.)
 * It keeps the figures of lib/demo.ts:
 * 38 of 51 clips accepted, 1,284,000 approved views, 6,420.00 of 10,000.00 SAR spent.
 * Rewards are always computed with rewardFor(), never typed in.
 */
import type { HomeKey } from './app';
import { rewardFor, type Terms } from './rules';

export type Platform = 'tiktok' | 'instagram' | 'youtube';
export type ClipStatus = 'approved' | 'review' | 'changes' | 'rejected';
export type CampaignStatus = 'active' | 'settled';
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
  name: HomeKey;
  status: CampaignStatus;
  /** Rewards budget in halalas.  */
  budget: number;
  spent: number;
  views: number;
  accepted: number;
  submitted: number;
  clippers: number;
  startsAt: string;
  endsAt: string;
  must: HomeKey[];
  never: HomeKey[];
}

export const openCampaign: Campaign = {
  name: 'demo.duhaPodcastSeason2', status: 'active', model: 'cpm', rate: 500, fixed: 0, minViews: 5000, clipCap: 150000,
  budget: 1000000, spent: 642000, views: 1284000, accepted: 38, submitted: 51, clippers: 17, startsAt: '2026-11-22', endsAt: '2027-01-15',
  must: ['demo.namePodcastCaption', 'demo.addTag', 'demo.showWordAdClearly'],
  never: ['demo.doNotChangeWhatGuest', 'demo.doNotUseCopyrightedMusic'],
};
/** Four of the people who joined it, and where they publish. */
export const people: { handle: string; on: Platform[] }[] = [
  { handle: '@rayan.demo', on: ['tiktok', 'instagram', 'youtube'] },
  { handle: '@layan.demo', on: ['instagram', 'tiktok'] },
  { handle: '@majed.demo', on: ['youtube', 'tiktok'] },
  { handle: '@noura.demo', on: ['tiktok', 'instagram'] },
];

/** One clip of that campaign under review, and what a reviewer writes when it cannot be accepted as it is. */
export const reviewed = { title: 'demo.firstCupISoldLost' as HomeKey, handle: '@rayan.demo', platform: 'tiktok' as Platform, views: 212000, source: 'platform' as const, postedAt: '2026-12-02', readAt: '2026-12-23T18:00' };
export const reviewedReward = rewardFor(reviewed.views, openCampaign).total;
export const answers: Record<'edit' | 'reject', { text: HomeKey; note: HomeKey }> = {
  edit: { text: 'demo.captionTagMissing', note: 'demo.addPodcastTagCaptionThen' },
  reject: { text: 'demo.meaningChangedMisleadingTitle', note: 'demo.cutDropsGuestsAnswerSo' },
};

/** «24 ديسمبر 11:30» */
export function formatStamp(iso: string, lang: 'ar' | 'en'): string { return `${formatDay(iso.slice(0, 10), lang)} ${iso.slice(11, 16)}`; }

/** Months are Gregorian in both languages (design system). */
export function formatDay(iso: string, lang: 'ar' | 'en', withYear = false): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
}

/** The long episode the clips are cut from. Seconds. */
export const episode = { title: 'demo.duhaPodcastEpisode14' as HomeKey, length: 4360 };
export function timecode(s: number): string {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(x).padStart(2, '0')}`;
}

/** The same client's earlier campaign, finished and settled: the example of a final report. */
export const settledCampaign: Campaign = {
  name: 'demo.khobarBranchOpening', status: 'settled', model: 'cpm', rate: 500, fixed: 0, minViews: 5000, clipCap: 100000,
  budget: 250000, spent: 248000, views: 496000, accepted: 14, submitted: 19, clippers: 9, startsAt: '2026-10-01', endsAt: '2026-10-25',
  must: [], never: [],
};
