import { describe, expect, it, vi } from 'vitest';
import { contentFields, fieldExamples } from '@/content/content-fields';
import { campaignFields, demoCampaigns, type Words } from '@/content/demo-campaigns';
import { homepageClips } from '@/content/homepage-clips';
import { readClipLink } from '@/lib/clips/link';
import { findCampaigns, nameOf, percentLeft, plainText, rewardEstimate, shortAmount, viewsLeft } from '@/lib/site/market';
import { stepOf, viewMarks, viewsAt, viewSteps } from '@/lib/site/view-scale';

vi.mock('server-only', () => ({}));
// The platforms are not asked for their pictures here: `npm run check:clips` does that.
vi.mock('@/lib/site/clip-previews', () => ({ avatarOf: async () => null, withPreviews: async (clip: unknown) => clip }));
const { campaignCard, campaignCards, campaignPage, fieldClips } = await import('@/lib/site/demo-campaigns');

const idOf = (url: string) => { const link = readClipLink(url); return link.ok ? link.videoId : null; };
const repeated = (list: readonly unknown[]) => list.filter((one, i) => list.indexOf(one) !== i);

/** Whole riyals, as the brief gives them: the reward for 1,000 views, the budget, what is left, and the platforms. */
const ordered: [name: string, rate: number, total: number, left: number, platforms: string[]][] = [
  ['دربحة', 6, 35_000, 23_500, ['instagram', 'tiktok', 'youtube']],
  ['بندريتا', 8, 50_000, 31_200, ['instagram', 'tiktok', 'youtube']],
  ['أبو فلة', 10, 100_000, 64_500, ['instagram', 'tiktok', 'youtube']],
  ['أبو جوليا', 5, 20_000, 12_750, ['instagram', 'tiktok']],
  ['جو حطاب', 7, 40_000, 28_400, ['instagram', 'tiktok', 'youtube']],
  ['فيصل السيف', 9, 30_000, 19_800, ['instagram', 'tiktok', 'youtube']],
  ['حسن كتبي', 8, 45_000, 36_000, ['instagram', 'tiktok', 'youtube']],
  ['محمد عدنان', 6, 25_000, 14_600, ['instagram', 'tiktok', 'youtube']],
  ['نور ستارز', 7, 35_000, 21_700, ['instagram', 'tiktok', 'youtube']],
];

describe('the settings file of the demo campaigns', () => {
  it('holds the nine that were ordered, with their exact figures, each marked as a demo', () => {
    expect(demoCampaigns.map((one) => [one.creator.name.ar, one.rate / 100, one.total / 100, one.remaining / 100, [...one.platforms].sort()])).toEqual(ordered);
    expect(demoCampaigns.every((one) => one.isDemo)).toBe(true);
  });

  it('repeats no address, creator, cover or clip', () => {
    for (const list of [demoCampaigns.map((one) => one.id), demoCampaigns.map((one) => one.slug), demoCampaigns.map((one) => one.creator.handle), demoCampaigns.map((one) => idOf(one.cover.url)), demoCampaigns.flatMap((one) => one.clips.map((clip) => idOf(clip.url)))]) {
      expect(list).not.toContain(null);
      expect(repeated(list)).toEqual([]);
    }
    for (const { slug } of demoCampaigns) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    // One campaign for each field, so that the gallery of fields has one to lead to.
    expect(demoCampaigns.map((one) => one.field).sort()).toEqual([...campaignFields].sort());
  });

  it('says something of its own on every page, in both languages', () => {
    const own = demoCampaigns.flatMap((one) => [one.title, one.summary, one.about, one.creator.knownFor, ...one.moments, ...one.requirements, ...one.avoid, ...one.publishing, ...one.questions.flatMap(({ q, a }) => [q, a])]);
    for (const words of own as Words[]) for (const text of [words.ar, words.en]) expect(text.trim()).not.toBe('');
    for (const lang of ['ar', 'en'] as const) for (const part of ['title', 'summary', 'about'] as const) expect(repeated(demoCampaigns.map((one) => one[part][lang])), `${part} ${lang}`).toEqual([]);
    for (const one of demoCampaigns) {
      expect(one.clips.length, one.slug).toBeGreaterThanOrEqual(3);
      expect(one.seconds[0], one.slug).toBeLessThan(one.seconds[1]);
      expect(one.remaining, one.slug).toBeLessThanOrEqual(one.total);
    }
  });
});

describe('the gallery of fields', () => {
  it('has one real clip for each of the nine, by nine creators, none of them seen elsewhere on the homepage', async () => {
    const shown = await fieldClips('ar');
    expect(shown.map((one) => one.field)).toEqual([...contentFields]);
    const examples = contentFields.map((field) => fieldExamples[field]);
    expect(repeated(examples.map((one) => one.handle))).toEqual([]);
    const elsewhere = [...homepageClips.map((clip) => clip.videoId), ...demoCampaigns.flatMap((one) => one.clips.map((clip) => idOf(clip.url)))];
    for (const one of examples) expect(elsewhere, one.url).not.toContain(idOf(one.url));
  });
});

describe('reading them for a page', () => {
  it('gives each in the page’s language, by its address, and nothing for an unknown one', async () => {
    expect((await campaignCards('ar')).map((one) => one.creator)).toEqual(ordered.map(([name]) => name));
    expect(await campaignPage('abu-julia-recipes', 'en')).toMatchObject({ creator: 'Abu Julia', isDemo: true, platforms: ['tiktok', 'instagram'] });
    expect((await campaignPage('abu-julia-recipes', 'en'))!.clips).toHaveLength(demoCampaigns[3]!.clips.length);
    expect((await campaignCard('abu-julia-recipes', 'ar'))!.clips).toEqual([]);
    expect(await campaignPage('nothing-by-this-name', 'ar')).toBeNull();
    expect(await campaignCard('nothing-by-this-name', 'ar')).toBeNull();
  });
});

describe('the estimate of a reward', () => {
  it('is views ÷ 1,000 × the rate: at 8 riyals, what the brief works out', () => {
    const at8 = { rate: 800, remaining: 100_000_000 };
    expect([10_000, 50_000, 100_000, 500_000, 1_000_000].map((views) => rewardEstimate(views, at8).reward / 100)).toEqual([80, 400, 800, 4_000, 8_000]);
  });

  it('is rounded down to the halala, and is never negative', () => {
    expect(rewardEstimate(1_999, { rate: 333, remaining: 1_000_000 }).reward).toBe(665);
    expect(rewardEstimate(-5, { rate: 600, remaining: 1_000_000 })).toMatchObject({ reward: 0, capped: false });
  });

  it('never passes what the campaign has left, and says when it stops there', () => {
    const abuJulia = { rate: 500, remaining: 1_275_000 };
    expect(viewsLeft(abuJulia)).toBe(2_550_000);
    expect(rewardEstimate(2_550_000, abuJulia)).toMatchObject({ reward: 1_275_000, capped: false });
    expect(rewardEstimate(3_000_000, abuJulia)).toMatchObject({ reward: 1_275_000, capped: true });
  });

  it('shows what is left in whole percent, never more than there is', () => {
    expect(percentLeft({ remaining: 2_350_000, total: 3_500_000 })).toBe(67);
    expect(percentLeft({ remaining: 999, total: 1_000 })).toBe(99);
    expect(percentLeft({ remaining: 0, total: 0 })).toBe(0);
    expect([800, 850, 2_350_000].map(shortAmount)).toEqual(['8', '8.50', '23,500']);
  });
});

describe('finding a campaign', async () => {
  const all = await campaignCards('ar');
  const names = (more: Partial<Parameters<typeof findCampaigns>[1]>) => findCampaigns(all, { text: '', field: null, platform: null, sort: 'featured', ...more }).map(nameOf);

  it('looks in both languages and forgives the letters people type for one another', () => {
    for (const text of ['أبو فلة', 'ابو فله', 'ابوفلة', 'aboflah', 'ABOFLAH', '  فلة ']) expect(names({ text }), text).toEqual(['أبو فلة']);
    expect(names({ text: 'ابو' })).toEqual(['أبو فلة', 'أبو جوليا']);
    expect(names({ text: 'joe hattab' })).toEqual(['جو حطاب']);
    expect(names({ text: 'لا أحد بهذا الاسم' })).toEqual([]);
    expect(plainText('مُحَمَّد  عدنان!')).toBe('محمد عدنان');
  });

  it('narrows by field and platform together', () => {
    expect(names({ platform: 'youtube' })).not.toContain('أبو جوليا');
    expect(names({ platform: 'tiktok' })).toHaveLength(9);
    expect(names({ field: 'food' })).toEqual(['أبو جوليا']);
    expect(names({ field: 'food', platform: 'youtube' })).toEqual([]);
  });

  it('puts the highest reward or the largest remaining budget first, and leaves equal ones in their order', () => {
    expect(names({ sort: 'reward' })).toEqual(['أبو فلة', 'فيصل السيف', 'بندريتا', 'حسن كتبي', 'جو حطاب', 'نور ستارز', 'دربحة', 'محمد عدنان', 'أبو جوليا']);
    expect(names({ sort: 'remaining' })).toEqual(['أبو فلة', 'حسن كتبي', 'بندريتا', 'جو حطاب', 'دربحة', 'نور ستارز', 'فيصل السيف', 'محمد عدنان', 'أبو جوليا']);
    expect(all.map((one) => one.creator)).toEqual(ordered.map(([name]) => name)); // the list it was given is not moved about
  });
});

describe('the slider of the calculator', () => {
  it('stops exactly on every ready number, and goes up all the way', () => {
    for (const mark of viewMarks) expect(viewsAt(stepOf(mark)), String(mark)).toBe(mark);
    const every = Array.from({ length: viewSteps + 1 }, (_, step) => viewsAt(step));
    every.slice(1).forEach((views, i) => expect(views).toBeGreaterThan(every[i]!));
    expect(every.every((views) => Number.isInteger(views) && views % 500 === 0)).toBe(true);
    expect([viewsAt(-3), viewsAt(viewSteps + 9), stepOf(9_000_000)]).toEqual([0, 1_000_000, viewSteps]);
  });
});
