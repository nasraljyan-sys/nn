import type { CampaignField } from '@/content/demo-campaigns';
import { exampleCampaign } from '@/content/example-campaign';
import type { ClipPlatform } from '@/content/homepage-clips';
import type { Platform } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount, formatCount } from '@/lib/money';
import { exampleOf } from '@/lib/rewards/example';
import type { PostedClip } from './clip-player';

/*
 * The campaigns a visitor is shown, in the page's own language, and the sums on them. There are
 * three kinds, and each says on its label which it is:
 *   demo     one of the nine of content/demo-campaigns.ts, in a creator's name (demo-campaigns.ts);
 *   open     a campaign of the platform that clippers can join today (open-campaigns.ts);
 *   example  one without a creator, when there is nothing else to show the steps with.
 * Nothing here touches the database or money.
 */

/** The fields of content, for a campaign as for a published clip. Their names are in `home.fields`. */
export type MarketField = PostedClip['category'];

interface AnyCampaign {
  id: string;
  /** The end of its page's address: /campaigns/<slug>. */
  slug: string;
  title: string;
  /** Null when it is about none of the fields we name. */
  field: MarketField | null;
  platforms: readonly Platform[];
  /** Whole halalas for 1,000 approved views; 0 when only the accepted clip is paid for. */
  rate: number;
  /** What the search looks in: names and titles in both languages. */
  find: string;
}

/** One of the nine: every figure of it is invented, and everything in its pictures is the creator's own. */
export interface DemoCard extends AnyCampaign {
  kind: 'demo';
  isDemo: true;
  field: CampaignField;
  creator: string;
  handle: string;
  summary: string;
  /** Whole halalas: the rewards budget, and what is left of it. */
  total: number;
  remaining: number;
  platforms: readonly ClipPlatform[];
  /** The creator's own video that the cover is a picture of, that picture's addresses, the best first, and the point of it to keep in sight. */
  cover: { url: string; sources: readonly string[]; focus: readonly [number, number] };
  /** The creator's own profile picture, or a still of theirs with the point to close in on. Null when their platform did not answer. */
  avatar: { src: string; focus?: readonly [number, number] } | null;
  /** Real clips the creator published, the first of which may move on the card. */
  clips: readonly PostedClip[];
}

/** A campaign of the platform, or the example. Its budget is never said, only the share that is left (BR-8.3). */
export interface OpenCard extends AnyCampaign {
  kind: 'open' | 'example';
  /** One made to try the platform with. */
  isDemo: boolean;
  /** Its field in the agency's own words, when it is none of those. */
  category: string | null;
  /** Whole halalas added once for an accepted clip; 0 when there are none. */
  fixed: number;
  minViews: number;
  /** Whether only the views above `minViews` are paid for. */
  excessOnly: boolean;
  /** Whole percent of the rewards budget. */
  left: number | null;
  /** The address of its cover. Null when it has none: no picture is made up for it. */
  cover: string | null;
}

export type CampaignCard = DemoCard | OpenCard;

/** What the page of one of the nine adds. */
export interface CampaignPage extends DemoCard {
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

/** What the label on a campaign says of it. */
export type CampaignLabel = 'demo' | 'open' | 'example';
export const labelOf = (campaign: CampaignCard): CampaignLabel => (campaign.isDemo ? 'demo' : campaign.kind);

/** The one label that is true of a whole list, or null when each has to say its own. */
export function labelOfAll(list: readonly CampaignCard[]): CampaignLabel | null {
  const labels = new Set(list.map(labelOf));
  return labels.size === 1 ? [...labels][0]! : null;
}

/** The name it goes by in a short list: whose content it is, or its title. */
export const nameOf = (campaign: CampaignCard): string => (campaign.kind === 'demo' ? campaign.creator : campaign.title);

/** What a page counts and explains with when no campaign is there to do it with. */
export const exampleCard = (locale: Locale): OpenCard => ({
  kind: 'example', isDemo: false, id: 'example', slug: '', title: exampleCampaign.title[locale], field: null, category: null, platforms: exampleCampaign.platforms,
  rate: exampleCampaign.rate, fixed: 0, minViews: 0, excessOnly: false, left: null, cover: null, find: '',
});

/* ── Sums ──────────────────────────────────────────────────────────────── */
type Budget = Pick<DemoCard, 'remaining' | 'total'>;

/** How much of the budget is left, in whole percent, rounded down so that it never promises more. Null when it is not known. */
export function percentLeft(campaign: Budget | Pick<OpenCard, 'left'>): number | null {
  if ('left' in campaign) return campaign.left;
  return campaign.total > 0 ? Math.floor((campaign.remaining * 100) / campaign.total) : 0;
}

/** How many approved views the remaining budget still pays for. */
export const viewsLeft = ({ remaining, rate }: Pick<DemoCard, 'remaining' | 'rate'>): number => (rate > 0 ? Math.floor((remaining * 1000) / rate) : 0);

export interface Estimate {
  reward: number;
  /** It stopped at what the campaign has left. */
  capped: boolean;
  /** Too few views for this campaign to pay for them. */
  below: boolean;
  /** The sum itself, as it is written: "100,000 ÷ 1,000 × 8 + 25". Null when no views are multiplied. */
  sum: string | null;
}

/**
 * The reward for a number of approved views: views ÷ 1,000 × the rate, rounded down to the halala
 * (BR-5.7). For a demo campaign it is never more than the campaign has left (BR-5.2). An open one adds
 * what it pays for the accepted clip and asks for its fewest views (BR-5.1); its limits for a clip
 * and a clipper are not public, and the page says that they may lower it. Laqta's fee is the
 * advertiser's and is kept apart from the rewards budget (BR-6.23), so nothing is taken from this.
 */
export function rewardEstimate(views: number, campaign: Pick<DemoCard, 'remaining' | 'rate'> | Pick<OpenCard, 'rate' | 'fixed' | 'minViews' | 'excessOnly'>): Estimate {
  const counted = Math.max(0, Math.floor(views));
  if ('fixed' in campaign) {
    const { rate, fixed, minViews, excessOnly } = campaign;
    const { counted: paid, total, belowMinimum } = exampleOf(counted, { rate, fixed, minViews, excessOnly, clipCap: null, clipperCap: null });
    return { reward: total, capped: false, below: belowMinimum, sum: rate > 0 && !belowMinimum ? sumOf(paid, rate, fixed) : null };
  }
  const whole = Math.floor((counted * campaign.rate) / 1000);
  const capped = whole > campaign.remaining;
  return { reward: capped ? campaign.remaining : whole, capped, below: false, sum: sumOf(counted, campaign.rate, 0) };
}
const sumOf = (views: number, rate: number, fixed: number) => `${formatCount(views)} ÷ 1,000 × ${shortAmount(rate)}${fixed > 0 ? ` + ${shortAmount(fixed)}` : ''}`;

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
  field: MarketField | null;
  platform: Platform | null;
  sort: CampaignSort;
}

const fixedOf = (one: CampaignCard) => (one.kind === 'demo' ? 0 : one.fixed);

/** Whether what is left can only be compared as a share: an open campaign says no amount. */
export const byShare = (all: readonly CampaignCard[]): boolean => all.some((one) => one.kind !== 'demo');

/** The campaigns that match, in the order asked for. Equal ones keep the order they were given in. */
export function findCampaigns(all: readonly CampaignCard[], { text, field, platform, sort }: CampaignQuery): CampaignCard[] {
  const words = plainText(text).split(' ').filter(Boolean);
  // A name of two words is often typed as one.
  const says = (one: CampaignCard) => { const joined = one.find.replaceAll(' ', ''); return words.every((word) => one.find.includes(word) || joined.includes(word)); };
  const found = all.filter((one) => (!field || one.field === field) && (!platform || (one.platforms as readonly Platform[]).includes(platform)) && says(one));
  if (sort === 'reward') return found.sort((a, b) => b.rate - a.rate || fixedOf(b) - fixedOf(a));
  if (sort !== 'remaining') return found;
  const share = byShare(all);
  const left = (one: CampaignCard) => (share || one.kind !== 'demo' ? (percentLeft(one) ?? -1) : one.remaining);
  return found.sort((a, b) => left(b) - left(a));
}

/** How many campaigns the homepage shows, in whichever order is asked for. */
export const ON_HOMEPAGE = 6;

/**
 * What is sent to a page that shows a few campaigns out of however many there are: the first ones,
 * and with them those that lead in any of the orders, so that each order starts with its true first.
 */
export function shortList(all: readonly CampaignCard[], first = 18): CampaignCard[] {
  const wanted = new Set([...all.slice(0, first), ...sorts.flatMap((sort) => findCampaigns(all, { text: '', field: null, platform: null, sort }).slice(0, ON_HOMEPAGE))]);
  return all.filter((one) => wanted.has(one));
}
