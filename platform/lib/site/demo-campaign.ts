import type { ClipPlatform } from '@/content/homepage-clips';
import type { CampaignField } from '@/content/demo-campaigns';
import { formatAmount } from '@/lib/money';
import type { PostedClip } from './clip-player';

/*
 * The nine demo campaigns as a page receives them, in its own language, and the sums on them.
 * They are read from content/demo-campaigns.ts (lib/site/demo-campaigns.ts does it on the server).
 * Nothing here touches the database, a real campaign or money.
 */

/** What a card, the calculator and the search need. */
export interface CampaignCard {
  isDemo: true;
  id: string;
  slug: string;
  field: CampaignField;
  creator: string;
  handle: string;
  title: string;
  summary: string;
  /** Whole halalas: the reward for 1,000 approved views, the rewards budget, and what is left of it. */
  rate: number;
  total: number;
  remaining: number;
  platforms: readonly ClipPlatform[];
  /** The creator's own video that the cover is a picture of, that picture's addresses, the best first, and the point of it to keep in sight. */
  cover: { url: string; sources: readonly string[]; focus: readonly [number, number] };
  /** The creator's own profile picture, or a still of theirs with the point to close in on. Null when their platform did not answer. */
  avatar: { src: string; focus?: readonly [number, number] } | null;
  /** Real clips the creator published, the first of which may move on the card. */
  clips: readonly PostedClip[];
  /** What the search looks in: names and titles in both languages. */
  find: string;
}

/** What its own page adds. */
export interface CampaignPage extends CampaignCard {
  about: string;
  knownFor: string;
  accounts: readonly { platform: ClipPlatform; url: string; label: string }[];
  moments: readonly string[];
  requirements: readonly string[];
  avoid: readonly string[];
  publishing: readonly string[];
  /** The clip's length in seconds, from and to. */
  seconds: readonly [number, number];
  questions: readonly { q: string; a: string }[];
}

/* ── Sums ──────────────────────────────────────────────────────────────── */
/** How much of the budget is left, in whole percent, rounded down so that it never promises more. */
export const percentLeft = ({ remaining, total }: Pick<CampaignCard, 'remaining' | 'total'>): number => (total > 0 ? Math.floor((remaining * 100) / total) : 0);

/** How many approved views the remaining budget still pays for. */
export const viewsLeft = ({ remaining, rate }: Pick<CampaignCard, 'remaining' | 'rate'>): number => (rate > 0 ? Math.floor((remaining * 1000) / rate) : 0);

/**
 * The reward for a number of approved views: views ÷ 1,000 × the rate, rounded down to the halala
 * (BR-5.7) and never more than the campaign has left (BR-5.2). Laqta's fee is the advertiser's and
 * is kept apart from the rewards budget (BR-6.23), so nothing is taken from this amount.
 */
export function rewardEstimate(views: number, campaign: Pick<CampaignCard, 'remaining' | 'rate'>): { reward: number; capped: boolean } {
  const whole = Math.floor((Math.max(0, Math.floor(views)) * campaign.rate) / 1000);
  return whole > campaign.remaining ? { reward: campaign.remaining, capped: true } : { reward: whole, capped: false };
}

/** An amount without the halalas when it has none: "8", "23,500", "8.50". */
export const shortAmount = (halalas: number): string => formatAmount(halalas).replace(/\.00$/, '');

/* ── Finding ───────────────────────────────────────────────────────────── */
/** Letters that people type for one another in Arabic are read as one, and marks are dropped. */
export const plainText = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064a')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export const sorts = ['featured', 'reward', 'remaining'] as const;
export type CampaignSort = (typeof sorts)[number];
export interface CampaignQuery {
  text: string;
  field: CampaignField | null;
  platform: ClipPlatform | null;
  sort: CampaignSort;
}

/** The campaigns that match, in the order asked for. Equal ones keep the order of the settings file. */
export function findCampaigns<T extends CampaignCard>(all: readonly T[], { text, field, platform, sort }: CampaignQuery): T[] {
  const words = plainText(text).split(' ').filter(Boolean);
  // A name of two words is often typed as one.
  const says = (one: T) => { const joined = one.find.replaceAll(' ', ''); return words.every((word) => one.find.includes(word) || joined.includes(word)); };
  const found = all.filter((one) => (!field || one.field === field) && (!platform || one.platforms.includes(platform)) && says(one));
  if (sort === 'reward') return found.sort((a, b) => b.rate - a.rate);
  if (sort === 'remaining') return found.sort((a, b) => b.remaining - a.remaining);
  return found;
}
