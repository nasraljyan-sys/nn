import { createElement as h, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { nextStepOf } from '@/components/brand-campaigns/next-step';
import { sectionNames, sectionsOf } from '@/components/brand-campaigns/sections';
import type { BrandMembership } from '@/lib/auth/context';
import { brandOffers } from '@/lib/campaigns/offers';
import type { CampaignRow, CampaignStatus, Funding, TimelineEntry } from '@/lib/campaigns/types';
import { messages } from '@/lib/i18n/messages';
import { renderServer } from './server-texts';

vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts);
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return { Link: ({ children, ...props }: { href: string; children?: ReactNode }) => react.createElement('a', props, children) };
});
vi.mock('@/lib/campaigns/actions', () => ({ cancelCampaignAction: vi.fn(), requestPauseAction: vi.fn() }));

const { ActionsSection } = await import('@/components/brand-campaigns/actions-section');
const { FundingBlock } = await import('@/components/brand-campaigns/funding-block');
const { StateNotes } = await import('@/components/brand-campaigns/state-notes');

type Member = Pick<BrandMembership, 'roles' | 'permissions'>;
const BO: Member = { roles: ['brand_owner'], permissions: {} };
const BR: Member = { roles: ['brand_member'], permissions: { request_campaign: true } };
const BM: Member = { roles: ['brand_member'], permissions: {} };
const BB: Member = { roles: ['brand_member'], permissions: { view_billing: true } };

const now = new Date('2026-12-23T09:00:00Z');
const at = '2026-12-23T08:00:00Z';
const row = (status: CampaignStatus, changes: Partial<CampaignRow> = {}) =>
  ({
    id: '00000000-0000-0000-0000-000000000001',
    status,
    status_reason: null,
    settled_at: null,
    ends_at: '2027-01-22T20:59:59Z',
    pause_requested_at: null,
    pause_request_note: null,
    submissions_closed_at: null,
    ...changes,
  }) as CampaignRow;

/** The words of a page, as a reader sees them. */
const words = (html: string) => html.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'");
const page = messages.en.brandCampaigns.page;

describe('the next step on the client’s campaign page', () => {
  const next = (campaign: CampaignRow, brand: Member, more: { funded?: boolean; ran?: boolean } = {}) =>
    nextStepOf({ campaign, offers: brandOffers({ campaign, brand }), funded: more.funded ?? false, ran: more.ran ?? false, now });

  it('is the reader’s own only when they may send the draft', () => {
    expect(next(row('draft'), BO)).toBe('draft');
    expect(next(row('draft', { status_reason: 'more footage' }), BR)).toBe('draft_returned');
    expect(next(row('draft', { status_reason: 'more footage' }), BM)).toBe('draft_reader');
  });

  it('follows the funding and the end day of an approved campaign', () => {
    expect(next(row('approved'), BO)).toBe('approved');
    expect(next(row('approved'), BO, { funded: true })).toBe('approved_funded');
    expect(next(row('approved', { ends_at: at }), BO, { funded: true })).toBe('approved_ended');
  });

  it('puts the client’s waiting request before everything else of a running campaign', () => {
    expect(next(row('active'), BO, { ran: true })).toBe('active');
    expect(next(row('active', { submissions_closed_at: at }), BO, { ran: true })).toBe('active_closed');
    expect(next(row('active', { submissions_closed_at: at, pause_requested_at: at }), BO, { ran: true })).toBe('active_pause_requested');
  });

  it('BR-2.10: announces a settlement only for a campaign cancelled while running', () => {
    expect(next(row('cancelled'), BO)).toBe('cancelled');
    expect(next(row('cancelled'), BM, { ran: true })).toBe('cancelled_unsettled');
    expect(next(row('cancelled', { settled_at: at }), BO, { ran: true })).toBe('cancelled');
  });
});

describe('the cards of the client’s campaign page', () => {
  const all = { terms: true, instructions: true, funding: true };
  const none = { terms: false, instructions: false, funding: false };
  const cards = (status: CampaignStatus, brand: Member, has = all, changes: Partial<CampaignRow> = {}) =>
    sectionsOf({ status, offers: brandOffers({ campaign: row(status, changes), brand }), has: { performance: false, ...has } });

  it('follow the state of the campaign', () => {
    expect(cards('draft', BO, none)).toEqual(['request', 'content', 'send', 'cancel', 'activity']);
    expect(cards('in_review', BO, none)).toEqual(['request', 'content', 'terms', 'instructions', 'cancel', 'activity']);
    expect(cards('approved', BO)).toEqual(['request', 'content', 'terms', 'instructions', 'funding', 'cancel', 'activity']);
    expect(cards('active', BR, { ...all, funding: false })).toEqual(['request', 'content', 'terms', 'instructions', 'pause', 'activity']);
    expect(cards('active', BO, all, { pause_requested_at: at })).toEqual(['request', 'content', 'terms', 'instructions', 'funding', 'activity']);
    expect(cards('cancelled', BO, none)).toEqual(['request', 'content', 'activity']);
  });

  it('offer a member without permissions nothing to do and no money', () => {
    for (const status of ['draft', 'in_review', 'approved', 'active', 'paused', 'completed', 'cancelled', 'settled'] as const) {
      expect(cards(status, BM).filter((name) => ['send', 'pause', 'cancel', 'funding'].includes(name))).toEqual([]);
      expect(cards(status, BB).filter((name) => ['send', 'pause', 'cancel'].includes(name))).toEqual([]);
      expect(cards(status, BR)).not.toContain('funding');
    }
    expect(cards('approved', BB)).toContain('funding');
  });

  it('each have a name in both languages', () => {
    for (const language of ['ar', 'en'] as const) for (const name of sectionNames) expect(messages[language].brandCampaigns.page.nav[name]).toBeTruthy();
  });
});

const funding: Funding = {
  due: { rewards: 1_000_000, fee: 200_000, vat: 0, total: 1_200_000, vat_base: 'undecided', vat_rate: 15 },
  funded: false,
  received: 300_000,
  client_balance: 300_000,
  budget_balance: 0,
  refundable: 450_000,
  simulated: true,
};

describe('cancelling and asking for a pause', () => {
  const actions = (campaign: CampaignRow, brand: Member, money: Funding | null) =>
    renderServer('en', h(ActionsSection, { campaign, offers: brandOffers({ campaign, brand }), funding: money })).then(words);

  it('BR-2.9: says that the funding of an approved campaign returns in full, to whoever cancels it', async () => {
    expect(await actions(row('approved'), BO, funding)).toContain(page.actions.cancelFunded);
    expect(await actions(row('approved'), BR, null)).toContain(page.actions.cancelIfFunded);
    const unpaid = await actions(row('approved'), BO, { ...funding, received: 0 });
    expect(unpaid).toContain(page.actions.cancelBody);
    expect(unpaid).not.toContain(page.actions.cancelFunded);
    expect(await actions(row('draft'), BR, null)).not.toContain(page.actions.cancelIfFunded);
  });

  it('BR-2.11: a running campaign is not cancelled here, a pause is asked for', async () => {
    const html = await actions(row('active'), BO, funding);
    expect(html).toContain(page.actions.pauseLead);
    expect(html).not.toContain(page.actions.cancelBody);
  });
});

describe('the money as the client reads it', () => {
  const block = (campaign: CampaignRow, changes: Partial<Funding> = {}) => renderServer('en', h(FundingBlock, { campaign, funding: { ...funding, ...changes }, locale: 'en' }));

  it('marks every amount as simulated and gives no figure for a VAT nobody decided on', async () => {
    const html = await block(row('approved'));
    expect(words(html)).toContain('12,000.00');
    expect(words(html)).toContain('3,000.00');
    expect(words(html)).toContain(messages.en.campaigns.vatBase.undecided);
    expect(words(html)).not.toContain('4,500.00');
    // Rewards, fee, total and received.
    expect(html.split(messages.en.common.simulated).length - 1).toBe(4);
  });

  it('says when a balance left from another campaign covers the total', async () => {
    expect(words(await block(row('approved')))).not.toContain(page.funding.covered);
    expect(words(await block(row('approved'), { client_balance: 1_200_000 }))).toContain(page.funding.covered);
  });

  it('shows what is to be returned once the campaign was cancelled or settled', async () => {
    const cancelled = words(await block(row('cancelled')));
    expect(cancelled).toContain(page.funding.returned);
    expect(cancelled).toContain('4,500.00');
    expect(cancelled).not.toContain(page.funding.received);
    expect(words(await block(row('cancelled'), { funded: true }))).toContain(page.funding.returnLater);
    expect(words(await block(row('settled', { settled_at: at }), { funded: true }))).toContain('was settled on');
  });
});

describe('the notes on the campaign’s state', () => {
  const note = (campaign: CampaignRow, returned: TimelineEntry | null = null) => renderServer('en', h(StateNotes, { campaign, returned, locale: 'en' })).then(words);

  it('shows the agency’s note, with who returned the request when that is known', async () => {
    const draft = row('draft', { status_reason: 'Send the whole episode' });
    expect(await note(draft)).toBe(`${page.notes.returned}Send the whole episode`);
    expect(await note(draft, { at, actor_name: 'Sara' } as TimelineEntry)).toMatch(/Returned on .* by Sara$/);
  });

  it('shows the client’s own request while it waits, and nothing when nobody wrote anything', async () => {
    expect(await note(row('active', { pause_requested_at: at, pause_request_note: 'We are rewording the ad' }))).toContain('We are rewording the ad');
    expect(await note(row('active'))).toBe('');
    expect(await note(row('draft'))).toBe('');
  });
});
