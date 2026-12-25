import { describe, expect, it } from 'vitest';
import { exampleOf, exampleRange, exampleTermsOf, explained, sumOf, type ExampleTerms } from '@/components/clipper-campaigns/reward-example';

const perThousand: ExampleTerms = { rate: 500, fixed: 0, minViews: 0, excessOnly: false, clipCap: null, clipperCap: null };

describe('the example of a reward on a campaign’s page', () => {
  it('multiplies in whole halalas and rounds down once, as the database does', () => {
    expect(exampleOf(31_000, perThousand).total).toBe(15_500);
    expect(exampleOf(1_999, { ...perThousand, rate: 333 }).total).toBe(665);
    expect(exampleOf(0, perThousand).total).toBe(0);
  });

  it('gives nothing for the views below the minimum, and counts all of them or only the ones above it', () => {
    const minimum = { ...perThousand, minViews: 10_000, fixed: 2_000 };
    expect(exampleOf(9_999, minimum)).toMatchObject({ counted: 0, total: 2_000, belowMinimum: true });
    expect(exampleOf(12_000, minimum)).toMatchObject({ counted: 12_000, total: 8_000 });
    expect(exampleOf(12_000, { ...minimum, excessOnly: true })).toMatchObject({ counted: 2_000, total: 3_000 });
  });

  it('stops at the cap of a clip, and the slider ends where the cap is reached', () => {
    const capped = { ...perThousand, clipCap: 20_000 };
    expect(exampleOf(50_000, capped)).toMatchObject({ total: 20_000, capped: 'clip' });
    expect(exampleRange(capped)).toBe(50_000);
    expect(exampleRange(perThousand)).toBe(100_000);
  });

  it('stops at the cap of a clipper where it is the lower of the two, or the only one', () => {
    const both = { ...perThousand, clipCap: 20_000, clipperCap: 15_000 };
    expect(exampleOf(50_000, both)).toMatchObject({ total: 15_000, capped: 'clipper' });
    expect(exampleOf(30_000, both)).toMatchObject({ total: 15_000, capped: null });
    expect(exampleOf(50_000, { ...both, clipperCap: 20_000 })).toMatchObject({ total: 20_000, capped: 'clip' });
    expect(exampleOf(50_000, { ...both, clipCap: null })).toMatchObject({ total: 15_000, capped: 'clipper' });
    expect(exampleRange({ ...both, clipCap: null })).toBe(50_000);
  });

  it('offers no example where views are not paid for', () => {
    const campaign = { rate_per_1000: null, fixed_reward: 5_000, min_views: 0, min_views_mode: 'all', clip_cap: null, clipper_cap: null } as const;
    expect(exampleTermsOf({ ...campaign, pricing_model: 'fixed' } as Parameters<typeof exampleTermsOf>[0])).toBeNull();
    expect(exampleTermsOf({ ...campaign, pricing_model: 'hybrid', rate_per_1000: 500 } as Parameters<typeof exampleTermsOf>[0])).toMatchObject({ rate: 500, fixed: 5_000 });
  });
});

describe('the arithmetic written beside an amount that was earned', () => {
  it('is written only when it gives that amount exactly', () => {
    expect(explained(15_500, 31_000, perThousand)).not.toBeNull();
    expect(explained(15_499, 31_000, perThousand)).toBeNull();
    expect(explained(20_000, 40_000, { ...perThousand, clipCap: 20_000 })).not.toBeNull();
    expect(explained(20_000, 50_000, { ...perThousand, clipCap: 20_000 })).toBeNull();
    expect(explained(15_500, 31_000, null)).toBeNull();
  });

  it('counts only what a later reading added, and leaves out a fixed part that is a reward of its own', () => {
    expect(sumOf(12_100, 42_600, 18_400, perThousand)).toMatchObject({ increase: true, example: { counted: 24_200 } });
    expect(sumOf(12_100, 42_600, null, perThousand)).toBeNull();
    expect(sumOf(15_500, 31_000, null, { ...perThousand, fixed: 2_000 })).toMatchObject({ increase: false, terms: { fixed: 0 } });
    expect(sumOf(17_500, 31_000, null, { ...perThousand, fixed: 2_000 })).toMatchObject({ increase: false, terms: { fixed: 2_000 } });
  });
});
