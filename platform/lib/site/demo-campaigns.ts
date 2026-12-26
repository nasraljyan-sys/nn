import 'server-only';
import { demoCampaigns, type DemoCampaign, type DemoClip, type Still, type Words } from '@/content/demo-campaigns';
import { contentFields, fieldExamples, type ContentField } from '@/content/content-fields';
import { readClipLink } from '@/lib/clips/link';
import type { Locale } from '@/lib/i18n/routing';
import { avatarOf, withPreviews } from './clip-previews';
import type { PostedClip } from './clip-player';
import { plainText, type CampaignCard, type CampaignPage } from './demo-campaign';
import { youtubeFrames } from './posted-clips';

/**
 * Reads the demo campaigns and the field gallery from `content/`, in one language. The covers and
 * the profile pictures come from the creators' own platforms (clip-previews.ts); no picture of
 * theirs is stored here, and none is drawn in its place when a platform does not answer.
 */

/** One published clip of a campaign's creator, ready for the players. Null when its address is not one clip. */
export function readDemoClip(entry: DemoClip, creator: { name: string; handle: string }, category: PostedClip['category'], locale: Locale): PostedClip | null {
  const link = readClipLink(entry.url);
  if (!link.ok || link.platform === 'snapchat' || link.platform === 'x') return null;
  return {
    id: link.videoId,
    platform: link.platform,
    url: entry.url,
    creator: creator.name,
    handle: entry.handle ?? creator.handle,
    title: entry.title[locale],
    category,
    source: null,
    wide: false,
    embeds: entry.embed !== false,
    previews: link.platform === 'youtube' ? youtubeFrames(link.videoId, entry.frame ?? 'official', false) : [],
  };
}

const idOf = (url: string): string => {
  const link = readClipLink(url);
  return link.ok ? link.videoId : '';
};
const FIELD_CATEGORY: Record<DemoCampaign['field'], PostedClip['category']> = {
  streaming: 'streaming', gaming: 'gaming', entertainment: 'challenges', food: 'food', travel: 'travel', tech: 'tech', cars: 'cars', sports: 'sports', lifestyle: 'lifestyle',
};
const both = ({ ar, en }: Words) => `${ar} ${en}`;

function cardOf(entry: DemoCampaign, locale: Locale): CampaignCard {
  const creator = { name: entry.creator.name[locale], handle: entry.creator.handle };
  return {
    isDemo: true,
    id: entry.id,
    slug: entry.slug,
    field: entry.field,
    creator: creator.name,
    handle: creator.handle,
    title: entry.title[locale],
    summary: entry.summary[locale],
    rate: entry.rate,
    total: entry.total,
    remaining: entry.remaining,
    platforms: entry.platforms,
    cover: { url: entry.cover.url, sources: youtubeFrames(idOf(entry.cover.url), entry.cover.frame, true), focus: entry.cover.focus },
    avatar: null,
    clips: entry.clips.map((clip) => readDemoClip(clip, creator, FIELD_CATEGORY[entry.field], locale)).filter((clip) => clip !== null),
    find: plainText([both(entry.creator.name), creator.handle, both(entry.title)].join(' ')),
  };
}

/** The creator's own profile picture, or the still of theirs that the settings name in its place. */
async function pictureOf(from: string | Still): Promise<CampaignCard['avatar']> {
  if (typeof from !== 'string') return { src: youtubeFrames(idOf(from.url), from.frame, true)[0]!, focus: from.focus };
  const src = await avatarOf(from);
  return src ? { src } : null;
}

/** Its pictures, asked from their platforms. `most`: how many of its clips the page shows. */
async function withPictures<T extends CampaignCard>(card: T, avatarFrom: string | Still, most: number): Promise<T> {
  const [avatar, clips] = await Promise.all([pictureOf(avatarFrom), Promise.all(card.clips.slice(0, most).map(withPreviews))]);
  return { ...card, avatar, clips };
}

/** All nine, for a grid of cards: each with the one clip that its card can play. */
export const campaignCards = (locale: Locale): Promise<CampaignCard[]> => Promise.all(demoCampaigns.map((entry) => withPictures(cardOf(entry, locale), entry.creator.avatar, 1)));

/** One of them as a card, without the clips: only its picture and its figures are shown. */
export async function campaignCard(slug: string, locale: Locale): Promise<CampaignCard | null> {
  const entry = demoCampaigns.find((one) => one.slug === slug);
  return entry ? { ...cardOf(entry, locale), clips: [] } : null;
}

/** One of them with everything its own page says, or null when there is none by that name. */
export async function campaignPage(slug: string, locale: Locale): Promise<CampaignPage | null> {
  const entry = demoCampaigns.find((one) => one.slug === slug);
  if (!entry) return null;
  const inLocale = (list: readonly Words[]) => list.map((words) => words[locale]);
  const page: CampaignPage = {
    ...cardOf(entry, locale),
    about: entry.about[locale],
    knownFor: entry.creator.knownFor[locale],
    accounts: entry.creator.accounts,
    moments: inLocale(entry.moments),
    requirements: inLocale(entry.requirements),
    avoid: inLocale(entry.avoid),
    publishing: inLocale(entry.publishing),
    seconds: entry.seconds,
    questions: entry.questions.map(({ q, a }) => ({ q: q[locale], a: a[locale] })),
  };
  return withPictures(page, entry.creator.avatar, page.clips.length);
}

/** One real clip for each of the nine fields of the homepage's gallery. */
export async function fieldClips(locale: Locale): Promise<{ field: ContentField; clip: PostedClip; focus?: readonly [number, number]; slice?: number }[]> {
  const list = await Promise.all(
    contentFields.map(async (field) => {
      const entry = fieldExamples[field];
      const clip = readDemoClip(entry, { name: entry.creator[locale], handle: entry.handle }, entry.category, locale);
      return clip && { field, clip: await withPreviews(clip), focus: entry.focus, slice: entry.slice };
    }),
  );
  return list.filter((one) => one !== null);
}
