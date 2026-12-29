import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { coverPath } from '@/lib/campaigns/cover';
import { byShare, exampleCard, findCampaigns, labelOf, labelOfAll, nameOf, ON_HOMEPAGE, percentLeft, rewardEstimate, shortList, type CampaignCard, type DemoCard, type OpenCard } from '@/lib/site/market';

/** What the database is asked, and what it answers with. Who may read what is supabase/tests/open-campaigns.test.ts. */
const asked: unknown[] = [];
let answer: () => { data: unknown; error: { message: string } | null } = () => ({ data: [], error: null });
vi.mock('@supabase/supabase-js', () => ({
  createClient: (_url: string, key: string) => ({ rpc: (name: string, args: unknown) => { asked.push([key, name, args]); return { abortSignal: async () => answer() }; } }),
}));
const settings = { production: false, demo: undefined as 'on' | 'off' | undefined };
vi.mock('@/lib/env', () => ({ get isProduction() { return settings.production; } }));
vi.mock('@/lib/env.server', () => ({ serverEnv: () => ({ SUPABASE_URL: 'http://stack.invalid', SUPABASE_PUBLISHABLE_KEY: 'the public key', DEMO_CAMPAIGNS: settings.demo }) }));
vi.mock('@/lib/site/clip-previews', () => ({ avatarOf: async () => null, withPreviews: async (clip: unknown) => clip }));

type Modules = typeof import('@/lib/site/open-campaigns') & typeof import('@/lib/site/campaigns');
let site: Modules;
beforeEach(async () => {
  asked.length = 0;
  Object.assign(settings, { production: false, demo: undefined });
  vi.resetModules(); // the list is kept in the module for half a minute
  site = { ...(await import('@/lib/site/open-campaigns')), ...(await import('@/lib/site/campaigns')) };
});
afterEach(() => { vi.useRealTimers(); });

type Row = Parameters<Modules['openCardOf']>[0];
const row = (part: Record<string, unknown> = {}): Row => ({
  id: 'c1', code: 'CM-0007', title_ar: 'مقاطع البودكاست', title_en: 'Podcast clips', category: 'بودكاست', platforms: ['tiktok', 'snapchat'],
  pricing_model: 'hybrid', rate_per_1000: 850, fixed_reward: 2_500, min_views: 5_000, min_views_mode: 'threshold', budget_remaining_pct: 71, cover_file_id: 'f1', is_demo: false, ...part,
}) as Row;
const card = (part: Record<string, unknown> = {}) => site.openCardOf(row(part), 'ar');

describe('a campaign of the platform on the public site', () => {
  it('is shown with what clippers are paid and the share that is left, and never with an amount of its budget', () => {
    const shown = card();
    expect(shown).toMatchObject({ kind: 'open', isDemo: false, slug: 'cm-0007', title: 'مقاطع البودكاست', field: 'podcast', category: null, rate: 850, fixed: 2_500, minViews: 5_000, excessOnly: false, left: 71, cover: coverPath('f1') });
    expect(labelOf(shown)).toBe('open');
    expect(percentLeft(shown)).toBe(71);
    expect(Object.keys(shown)).not.toEqual(expect.arrayContaining(['total']));
    expect(Object.keys(shown)).not.toEqual(expect.arrayContaining(['remaining']));
    expect(site.openCardOf(row(), 'en').title).toBe('Podcast clips');
    expect(site.openCardOf(row({ title_en: ' ' }), 'en').title).toBe('مقاطع البودكاست');
  });

  it('counts only the part of the price its model has', () => {
    expect(card({ pricing_model: 'cpm' })).toMatchObject({ rate: 850, fixed: 0 });
    expect(card({ pricing_model: 'fixed' })).toMatchObject({ rate: 0, fixed: 2_500 });
    expect(card({ rate_per_1000: null, fixed_reward: null, cover_file_id: null, budget_remaining_pct: null })).toMatchObject({ rate: 0, fixed: 0, cover: null, left: null });
  });

  it('knows its field by our name for it in either language, and otherwise keeps the agency’s words', () => {
    for (const category of ['سيارات', ' Cars ', 'cars']) expect(card({ category }), category).toMatchObject({ field: 'cars', category: null });
    expect(card({ category: 'قهوة مختصة' })).toMatchObject({ field: null, category: 'قهوة مختصة' });
    expect(card({ category: null })).toMatchObject({ field: null, category: null });
  });

  it('is said to be a demo when it was made as one', () => {
    expect(labelOf(card({ is_demo: true }))).toBe('demo');
  });
});

describe('the estimate for one of them', () => {
  const estimate = (views: number, part: Record<string, unknown> = {}) => rewardEstimate(views, card(part));
  it('adds what the accepted clip is paid, and pays nothing under the fewest views', () => {
    expect(estimate(100_000)).toEqual({ reward: 87_500, capped: false, below: false, sum: '100,000 ÷ 1,000 × 8.50 + 25' });
    expect(estimate(4_999)).toMatchObject({ below: true, sum: null });
    expect(estimate(100_000, { min_views_mode: 'excess', fixed_reward: null })).toMatchObject({ reward: 80_750, sum: '95,000 ÷ 1,000 × 8.50' });
  });

  it('is the clip’s own reward when views are not paid for', () => {
    expect(estimate(1_000_000, { pricing_model: 'fixed', min_views: 0 })).toMatchObject({ reward: 2_500, sum: null });
  });
});

describe('reading them', () => {
  it('asks once for everybody in half a minute, with the public key', async () => {
    vi.useFakeTimers();
    answer = () => ({ data: [row()], error: null });
    const [ar, en] = await Promise.all([site.openCampaigns('ar'), site.openCampaigns('en')]);
    expect([ar[0]!.title, en[0]!.title]).toEqual(['مقاطع البودكاست', 'Podcast clips']);
    expect(asked).toEqual([['the public key', 'open_campaigns', {}]]);
    vi.advanceTimersByTime(31_000);
    await site.openCampaigns('ar');
    expect(asked).toHaveLength(2);
  });

  it('shows the last ones known when the database does not answer, and none before it ever has', async () => {
    vi.useFakeTimers();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    answer = () => ({ data: null, error: { message: 'no answer' } });
    expect(await site.openCampaigns('ar')).toEqual([]);
    vi.advanceTimersByTime(31_000);
    answer = () => ({ data: [row()], error: null });
    expect(await site.openCampaigns('ar')).toHaveLength(1);
    vi.advanceTimersByTime(31_000);
    answer = () => ({ data: null, error: { message: 'no answer' } });
    expect(await site.openCampaigns('ar')).toHaveLength(1);
    expect(said).toHaveBeenCalledTimes(2);
    said.mockRestore();
  });

  it('asks for one campaign by its address, and not at all for what cannot be one', async () => {
    answer = () => ({ data: [row()], error: null });
    expect(await site.openCampaign('cm-0007', 'ar')).toMatchObject({ slug: 'cm-0007' });
    expect(asked).toEqual([['the public key', 'open_campaigns', { p_code: 'cm-0007' }]]);
    for (const other of ['cm-7', 'CM-0007', 'abu-julia-recipes', "cm-0007'--"]) expect(await site.openCampaign(other, 'ar')).toBeNull();
    expect(asked).toHaveLength(1);
    answer = () => ({ data: [], error: null });
    expect(await site.openCampaign('cm-0008', 'ar')).toBeNull();
  });
});

describe('which campaigns the site shows', () => {
  it('the nine demo ones stand beside them until the site is public, unless it is said otherwise', () => {
    const shown = (production: boolean, demo?: 'on' | 'off') => { Object.assign(settings, { production, demo }); return site.demoShown(); };
    expect([shown(false), shown(true), shown(false, 'off'), shown(true, 'on')]).toEqual([true, false, false, true]);
  });

  it('the open ones first; without the nine only they are left', async () => {
    answer = () => ({ data: [row()], error: null });
    const all = await site.allCampaigns('ar');
    expect(all.map((one) => one.kind)).toEqual(['open', ...Array.from({ length: 9 }, () => 'demo')]);
    expect(labelOfAll(all)).toBeNull();
    settings.demo = 'off';
    expect(await site.someCampaigns('ar')).toMatchObject({ count: 1, campaigns: [{ slug: 'cm-0007' }] });
    expect(labelOfAll(await site.allCampaigns('ar'))).toBe('open');
  });

  it('with none of either the steps have an example, which says what it is', () => {
    const example = exampleCard('ar');
    expect(labelOf(example)).toBe('example');
    expect(rewardEstimate(100_000, example).reward).toBe(example.rate * 100);
    expect(nameOf(example)).toBe(example.title);
  });
});

describe('many of them', () => {
  const many = (count: number): OpenCard[] => Array.from({ length: count }, (_, i) => card({ id: `c${i}`, code: `CM-${String(i).padStart(4, '0')}`, rate_per_1000: 100 + ((i * 37) % 97), fixed_reward: i, budget_remaining_pct: (i * 53) % 101 }));

  it('are put in order by the reward and by the share that is left', () => {
    const all = many(40);
    const by = (sort: 'reward' | 'remaining') => findCampaigns(all, { text: '', field: null, platform: null, sort }) as OpenCard[];
    expect(by('reward').map((one) => one.rate)).toEqual(all.map((one) => one.rate).sort((a, b) => b - a));
    expect(by('remaining').map((one) => one.left!)).toEqual(all.map((one) => one.left!).sort((a, b) => b - a));
    const demo = { kind: 'demo', isDemo: true, rate: 900, remaining: 5, total: 10, find: '' } as unknown as DemoCard;
    expect([byShare([demo]), byShare([demo, ...all])]).toEqual([false, true]);
  });

  it('are not all sent to the homepage, but each order there starts with its true first ones', () => {
    const all: CampaignCard[] = many(120);
    const few = shortList(all);
    expect(few.length).toBeLessThan(40);
    expect(few.slice(0, 18)).toEqual(all.slice(0, 18));
    for (const sort of ['featured', 'reward', 'remaining'] as const) {
      const first = (list: readonly CampaignCard[]) => findCampaigns(list, { text: '', field: null, platform: null, sort }).slice(0, ON_HOMEPAGE).map((one) => one.id);
      expect(first(few), sort).toEqual(first(all));
    }
  });
});

describe('the health check', () => {
  it('says only whether the database answers, and does not ask it again for each visitor', async () => {
    const { GET } = await import('@/app/api/v1/health/route');
    const checked = async () => { const response = await GET(); return [response.status, await response.text(), response.headers.get('cache-control')]; };
    answer = () => ({ data: [], error: null });
    vi.useFakeTimers();
    expect(await checked()).toEqual([200, '{"ok":true}', 'no-store']);
    expect(asked).toEqual([['the public key', 'open_campaigns', { p_code: 'none' }]]);

    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    answer = () => ({ data: null, error: { message: 'connection refused at 10.0.0.1' } });
    expect((await checked())[0]).toBe(200); // within ten seconds: the last answer
    vi.advanceTimersByTime(10_000);
    expect(await checked()).toEqual([503, '{"ok":false}', 'no-store']);
    expect(logged).toHaveBeenCalledTimes(1);
    answer = () => ({ data: [], error: null });
  });
});
