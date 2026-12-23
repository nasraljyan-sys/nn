import { createElement as h, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { CampaignRow, Funding, FundingRecord, TermsVersion } from '@/lib/campaigns/types';
import { messages } from '@/lib/i18n/messages';
import { instructionsNextInput, termsFields, termsInput } from '@/lib/validation/campaigns';
import { renderServer } from './server-texts';

vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts);
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return { Link: ({ children, ...props }: { href: string; children?: ReactNode }) => react.createElement('a', props, children) };
});
vi.mock('@/lib/campaigns/actions', () => ({ setTermsAction: vi.fn(), publishInstructionsAction: vi.fn(), recordFundingAction: vi.fn(), confirmFundingAction: vi.fn(), settleCampaignAction: vi.fn() }));

const { instructionsValuesOf, pricesOf, termsValuesOf } = await import('@/components/admin-campaign-deal/deal-values');
const { FundingSection } = await import('@/components/admin-campaign-deal/funding-section');
const { InstructionsSection } = await import('@/components/admin-campaign-deal/instructions-section');
const { TermsSection } = await import('@/components/admin-campaign-deal/terms-section');

const deal = messages.en.adminCampaignDeal;
const vocabulary = messages.en.campaigns;
/** The words of a page, as a reader sees them. */
const words = (html: string) => html.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
/** The value a control of the page starts with. */
const valueOf = (html: string, name: string) => new RegExp(`<input[^>]*name="${name}"[^>]*>`).exec(html)?.[0].match(/ value="([^"]*)"/)?.[1] ?? '';

const unset = {
  id: '00000000-0000-0000-0000-000000000001',
  status: 'in_review',
  pricing_model: null,
  rate_per_1000: null,
  fixed_reward: null,
  rewards_budget: null,
  fee_model: null,
  fee_amount: null,
  // What the database gives a new row: figures nobody chose.
  min_views: 0,
  clip_cap: null,
  clipper_cap: null,
  starts_at: null,
  ends_at: null,
  review_reserve_pct: null,
  close_submissions_pct: null,
  earning_window_days: null,
  hold_days: null,
  client_can_review: false,
  audience_rule: null,
  current_terms_version: null,
  settled_at: null,
} as unknown as CampaignRow;
const agreed = {
  ...unset,
  pricing_model: 'hybrid',
  rate_per_1000: 550,
  fixed_reward: 2_000,
  rewards_budget: 4_000_000,
  fee_model: { type: 'percent_min', percent: 12.5, minimum: 300_000 },
  fee_amount: 500_000,
  min_views: 1_500,
  clip_cap: 75_000,
  starts_at: '2098-12-31T21:00:00Z',
  ends_at: '2099-02-28T20:59:59Z',
  review_reserve_pct: 10,
  close_submissions_pct: 92.5,
  earning_window_days: 30,
  hold_days: 7,
  client_can_review: true,
} as unknown as CampaignRow;
const version = (number: number, body: string): TermsVersion => ({ version: number, body_ar: body, body_en: null, requirements: { hashtags: ['podcast', 'cut'], disclosure: true }, change_note: null, published_at: '2026-12-22T09:00:00Z' });
const versions = [version(1, 'first text'), version(2, 'second text')];

const due = { rewards: 4_000_000, fee: 500_000, vat: 0, total: 4_500_000, vat_base: 'undecided', vat_rate: 15 } as const;
const money: Funding = { due, funded: false, received: 0, client_balance: 0, budget_balance: 0, refundable: 0, simulated: true };
const record = (changes: Partial<FundingRecord> = {}): FundingRecord => ({ id: 'r1', amount: 4_500_000, method: 'simulated', status: 'pending', is_simulated: true, created_at: '2026-12-22T09:00:00Z', confirmed_at: null, ...changes });
const nobody = { record: false, confirm: false, settle: false };
const funding = (status: string, answer: Funding | null, records: FundingRecord[], can: Partial<typeof nobody> = {}, more: object = {}) =>
  renderServer('en', h(FundingSection, { campaign: { ...agreed, status, ...more } as CampaignRow, funding: answer, records, invoices: [{ id: 'i1', number: 'CM-INV-2026-00001' }], can: { ...nobody, ...can }, locale: 'en' }));

describe('the terms form', () => {
  it('starts empty while nothing was agreed, whatever the row holds by default', async () => {
    expect(termsValuesOf(unset)).toBeNull();
    const defaults = { close_submissions_pct: 95, earning_window_days: 30, hold_days: 7 };
    const html = await renderServer('en', h(TermsSection, { campaign: unset, canEdit: true, defaults, locale: 'en' }));
    for (const name of termsFields) if (name !== 'campaign_id') expect(valueOf(html, name) === '' || name === 'client_can_review', name).toBe(true);
    expect(html).not.toContain(' checked=');
    // The agency's usual values are said, not filled in.
    for (const usual of ['95%', '30 days', '7 days']) expect(words(html)).toContain(`The usual value at the moment: ${usual}.`);
    expect(words(html)).toContain(deal.terms.firstTime);
  });

  it('opens again with what was saved, in a form the server takes unchanged', () => {
    const saved = termsValuesOf(agreed);
    expect(saved).toMatchObject({ rate_per_1000: '5.50', fee_type: 'percent_min', fee_percent: '12.5', fee_minimum: '3,000.00', fee_fixed: '', min_views: '1,500', clipper_cap: '', starts_on: '2099-01-01', ends_on: '2099-02-28', client_can_review: '1' });
    const parsed = termsInput.safeParse({ ...saved, campaign_id: agreed.id });
    expect(parsed.data).toMatchObject({ rate_per_1000: 550, fixed_reward: 2_000, rewards_budget: 4_000_000, fee_percent: 12.5, fee_minimum: 300_000, min_views: 1_500, clip_cap: 75_000, clipper_cap: null, close_submissions_pct: 92.5 });
  });

  it('BR-2.3 is gone once the campaign left review, and says what is fixed', async () => {
    const read = (status: string) => renderServer('en', h(TermsSection, { campaign: { ...agreed, status } as CampaignRow, canEdit: false, defaults: null, locale: 'en' }));
    const active = await read('active');
    expect(active).not.toContain('<form');
    expect(words(active)).toContain(deal.terms.fixed);
    expect(active).toContain('5,000.00');
    // After the end there are no new versions either.
    expect(words(await read('completed'))).toContain(deal.terms.fixedEnded);
    expect(words(await read('completed'))).not.toContain(deal.terms.fixed);
    // Someone from finance, during the review.
    expect(words(await read('in_review'))).toContain(deal.terms.inReview);
  });
});

describe('the instructions form', () => {
  it('starts from the newest version, with an empty note', () => {
    const saved = instructionsValuesOf(agreed, versions);
    expect(saved).toMatchObject({ body_ar: 'second text', hashtags: '#podcast #cut', disclosure: '1', change_note: '', fixed_reward: '20.00' });
    const parsed = instructionsNextInput('hybrid').safeParse({ ...saved, campaign_id: agreed.id, body_ar: 'a text long enough', change_note: 'price' });
    expect(parsed.data).toMatchObject({ hashtags: ['podcast', 'cut'], rate_per_1000: 550, clipper_cap: null });
  });

  it('BR-2.12 carries the prices the model uses, only after approval', async () => {
    expect([pricesOf('cpm'), pricesOf('fixed'), pricesOf('hybrid')]).toEqual([['rate_per_1000'], ['fixed_reward'], ['rate_per_1000', 'fixed_reward']]);
    const section = (mode: 'first' | 'next' | 'read', changes: object, list = versions) =>
      renderServer('en', h(InstructionsSection, { campaign: { ...agreed, current_terms_version: list.length || null, ...changes } as CampaignRow, versions: list, mode, locale: 'en' }));

    const first = await section('first', {}, []);
    expect(first).not.toContain('name="min_views"');
    expect(first).not.toContain('name="change_note"');
    expect(words(first)).toContain('Publish version 1');

    const second = await section('first', {});
    expect(second).toContain('name="change_note"');
    expect(second).not.toContain('name="rate_per_1000"');

    const next = await section('next', { status: 'active', pricing_model: 'cpm' });
    expect(valueOf(next, 'rate_per_1000')).toBe('5.50');
    expect(next).not.toContain('name="fixed_reward"');
    expect(words(next)).toContain(deal.instructions.nextJoined);
    expect(words(next)).toContain('Publish version 3');
    expect(words(await section('next', { status: 'approved' }))).toContain(deal.instructions.nextNobody);

    const read = await section('read', { status: 'settled' });
    expect(read).not.toContain('<form');
    expect(words(read)).toContain('second text');
  });
});

describe('the funding card', () => {
  it('BR-6.17 marks every amount as simulated and says that no money moved', async () => {
    const html = await funding('approved', { ...money, received: 100, client_balance: 100 }, [record({ amount: 100 })], { record: true, confirm: true });
    const amounts = words(html).match(/[\d,]+\.\d\d SAR/g) ?? [];
    // The table is drawn twice (wide and narrow); the hint of the field is the one plain figure.
    expect(amounts).toHaveLength(9);
    expect(html.match(new RegExp(`>${messages.en.common.simulated}</span>`, 'g'))).toHaveLength(8);
    expect(words(html)).toContain(deal.funding.simulatedLead);
    // Without a basis there is a sentence, not a zero.
    expect(words(html)).toContain(vocabulary.vatBase.undecided);
    const decided = await funding('approved', { ...money, due: { ...due, vat: 75_000, total: 4_575_000, vat_base: 'fee_only' } }, [], {});
    expect(words(decided)).toContain('750.00 SAR');
    expect(words(decided)).toContain('15% · On the fee only');
  });

  it('BR-6.2 offers confirming only when the balance covers the total, and then folds the form away', async () => {
    const short = await funding('approved', { ...money, received: 1_000_000, client_balance: 1_000_000 }, [record({ amount: 1_000_000 })], { record: true, confirm: true });
    expect(words(short)).toContain('35,000.00');
    expect(words(short)).toContain(vocabulary.funding.partial);
    expect(words(short)).not.toContain(deal.funding.confirm);
    expect(short).not.toContain('<details');
    expect(valueOf(short, 'amount')).toBe('');
    expect(valueOf(short, 'idempotency_key')).toMatch(/^[0-9a-f-]{36}$/);

    const ready = await funding('approved', { ...money, received: 4_500_000, client_balance: 4_500_000 }, [record()], { record: true, confirm: true });
    expect(words(ready)).toContain(deal.funding.confirm);
    expect(ready).toMatch(/<details.*name="amount"/s);

    // A campaign manager reads the same card and is told who acts.
    const manager = await funding('approved', money, []);
    expect(manager).not.toContain('<form');
    expect(words(manager)).toContain(deal.funding.byFinance);
  });

  it('BR-2.8 offers settling to finance, and shows the refundable balance afterwards', async () => {
    const funded = { ...money, funded: true, received: 4_500_000, budget_balance: 4_000_000 };
    const confirmed = [record({ status: 'confirmed' })];
    const waiting = await funding('completed', funded, confirmed, { settle: true });
    expect(words(waiting)).toContain(deal.settle.what);
    expect(words(waiting)).toContain(deal.settle.settle);
    expect(words(waiting)).not.toContain(deal.settle.refundable);
    expect(words(await funding('completed', funded, confirmed))).toContain(deal.settle.byFinance);

    const settled = await funding('settled', { ...funded, budget_balance: 0, refundable: 4_000_000 }, confirmed, { record: true }, { settled_at: '2026-12-23T09:00:00Z' });
    expect(words(settled)).toContain(deal.settle.refundable);
    expect(settled).toContain('/admin/withdrawals?show=refunds');
    expect(settled).toContain('/admin/invoices/i1');
    expect(settled).not.toContain('<button');
  });

  it('BR-2.9 of a cancelled campaign says where the money went, not that something is due', async () => {
    const refunded = await funding('cancelled', { ...money, refundable: 4_500_000 }, [record({ status: 'failed' })]);
    expect(words(refunded)).toContain(deal.settle.refunded);
    expect(words(refunded)).toContain(deal.funding.failedNote);
    expect(words(refunded)).toContain(deal.funding.wasDue);
    for (const gone of [deal.funding.received, vocabulary.funding.awaiting, deal.funding.byFinance]) expect(words(refunded)).not.toContain(gone);

    expect(words(await funding('cancelled', { ...money, due: null }, []))).toContain(deal.funding.neverFunded);
    expect(words(await funding('approved', null, []))).toContain(deal.funding.noTerms);
    // Cancelled while it ran: finance still settles it.
    expect(words(await funding('cancelled', { ...money, funded: true, budget_balance: 1_000 }, [record({ status: 'confirmed' })], { settle: true }))).toContain(deal.settle.settle);
  });
});
