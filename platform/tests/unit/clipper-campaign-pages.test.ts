import { createElement as h, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { closedToNewcomer, noticeLinesOf, rewardsOf, showsBudget, standingKindOf } from '@/components/clipper-campaigns/view';
import { clipperOffers, clipperViewOf } from '@/lib/campaigns/offers';
import type { ClipperCampaign, ClipperStatus, ClipperTerms } from '@/lib/campaigns/types';
import { messages } from '@/lib/i18n/messages';
import { renderServer } from './server-texts';
import { renderWithTexts } from './with-texts';

vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts);
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return { Link: ({ children, ...props }: { href: string; children?: ReactNode }) => react.createElement('a', props, children) };
});
vi.mock('@/lib/campaigns/actions', () => ({ joinCampaignAction: vi.fn(), leaveCampaignAction: vi.fn() }));

const { CampaignCard } = await import('@/components/clipper-campaigns/campaign-card');
const { JoinForm } = await import('@/components/clipper-campaigns/join-form');
const { StandingNotice } = await import('@/components/clipper-campaigns/standing-notice');
const { StateNotice } = await import('@/components/clipper-campaigns/state-notice');

const now = new Date('2026-12-23T09:00:00Z');
const past = '2026-12-20T20:59:59Z';
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('&#x27;', "'").replace(/\s+/g, ' ');

const campaign = (changes: Partial<ClipperCampaign> = {}): ClipperCampaign => ({
  id: 'c1',
  code: 'CM-0001',
  title_ar: 'حملة',
  title_en: 'A campaign',
  objective: null,
  audience_note: null,
  category: null,
  status: 'active',
  platforms: ['tiktok'],
  pricing_model: 'cpm',
  rate_per_1000: 500,
  fixed_reward: null,
  min_views: 1000,
  min_views_mode: 'threshold',
  clip_cap: null,
  clipper_cap: null,
  earning_window_days: 30,
  hold_days: 3,
  audience_rule: null,
  starts_at: '2026-12-01T21:00:00Z',
  ends_at: '2027-01-21T20:59:59Z',
  submissions_closed_at: null,
  current_terms_version: 1,
  is_demo: false,
  cover_file_id: null,
  brand_name_ar: 'عميل',
  brand_name_en: 'A client',
  joined: false,
  budget_remaining_pct: 62,
  accepted_terms_version: null,
  participation: null,
  ...changes,
});
const inIt = (changes: Partial<ClipperCampaign> = {}) => campaign({ participation: 'joined', joined: true, accepted_terms_version: 1, ...changes });
const stand = (row: ClipperCampaign, standing: ClipperStatus = 'approved') => {
  const view = clipperViewOf({ row, standing, now });
  return { view, offers: clipperOffers(view, row, now) };
};
const linesOf = (row: ClipperCampaign) => {
  const { view, offers } = stand(row);
  return noticeLinesOf(view, offers, row, now);
};

describe('what the clipper is told', () => {
  it('BR-8.1: names why no campaign is offered', () => {
    expect(standingKindOf('applied', null)).toBe('missing');
    expect(standingKindOf('applied', 'pending')).toBe('pending');
    expect(standingKindOf('applied', 'rejected')).toBe('rejected');
    expect(standingKindOf('suspended', null)).toBe('suspended');
    expect(standingKindOf('banned', 'approved')).toBe('banned');
  });

  it('shows only the prices the pricing model uses', () => {
    const prices = { rate_per_1000: 500, fixed_reward: 2000 };
    expect(rewardsOf({ pricing_model: 'cpm', ...prices }).map((reward) => reward.kind)).toEqual(['rate_per_1000']);
    expect(rewardsOf({ pricing_model: 'fixed', ...prices }).map((reward) => reward.kind)).toEqual(['fixed_reward']);
    expect(rewardsOf({ pricing_model: 'hybrid', ...prices })).toHaveLength(2);
    expect(rewardsOf({ pricing_model: null, ...prices })).toEqual([]);
  });

  it('shows what is left of the budget only while it can be spent', () => {
    expect(showsBudget({ status: 'active' })).toBe(true);
    expect(showsBudget({ status: 'paused' })).toBe(true);
    expect(showsBudget({ status: 'completed' })).toBe(false);
    expect(showsBudget({ status: 'settled' })).toBe(false);
  });

  it('BR-2.13: calls a campaign closed to those outside it, not to those in it', () => {
    const closed = (row: ClipperCampaign) => {
      const { view, offers } = stand(row);
      return closedToNewcomer(view, offers, row.status);
    };
    expect(closed(campaign())).toBe(false);
    expect(closed(campaign({ submissions_closed_at: past }))).toBe(true);
    expect(closed(campaign({ ends_at: past }))).toBe(true);
    expect(closed(campaign({ participation: 'left', submissions_closed_at: past }))).toBe(true);
    expect(closed(campaign({ participation: 'left' }))).toBe(false);
    expect(closed(campaign({ participation: 'left', status: 'paused' }))).toBe(false);
    expect(closed(inIt({ submissions_closed_at: past }))).toBe(false);
  });

  it('adds what matters to somebody who is in it', () => {
    expect(linesOf(inIt())).toEqual([]);
    expect(linesOf(inIt({ status: 'paused' }))).toEqual(['paused']);
    expect(linesOf(inIt({ submissions_closed_at: past, ends_at: past }))).toEqual(['submissions_closed', 'end_passed']);
    expect(linesOf(inIt({ current_terms_version: 2 }))).toEqual(['accept']);
    expect(linesOf(inIt({ current_terms_version: 2, status: 'paused' }))).toEqual(['accept', 'paused']);
    expect(linesOf(inIt({ current_terms_version: 2, ends_at: past }))).toEqual(['accept_late']);
  });

  it('promises a way back only where there is one', () => {
    const left = (changes: Partial<ClipperCampaign> = {}) => campaign({ participation: 'left', accepted_terms_version: 1, ...changes });
    expect(linesOf(left())).toEqual(['rejoin']);
    expect(linesOf(left({ status: 'paused' }))).toEqual(['rejoin_paused']);
    expect(linesOf(left({ ends_at: past }))).toEqual(['rejoin_closed']);
    expect(linesOf(campaign({ participation: 'removed' }))).toEqual([]);
  });
});

describe('the pieces of the clipper pages', () => {
  const card = (row: ClipperCampaign) => renderServer('en', h(CampaignCard, { campaign: row, standing: 'approved', now, locale: 'en' }));

  it('BR-8.3: a card gives the share left of the budget and one link, named by the title', async () => {
    const html = await card(campaign());
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain('href="/clipper/campaigns/c1"');
    expect(words(html)).toContain('62%');
    expect(words(html)).toContain(messages.en.clipperCampaigns.card.rate_per_1000);
    expect(words(html)).not.toContain(messages.en.clipperCampaigns.card.fixed_reward);
  });

  it('a card carries the chips of its state', async () => {
    const { card: texts } = messages.en.clipperCampaigns;
    expect(words(await card(inIt({ current_terms_version: 2, status: 'paused' })))).toMatch(new RegExp(`Joined.*${texts.changed}.*Paused`));
    expect(words(await card(campaign({ submissions_closed_at: past })))).toContain(texts.closed);
    const ended = words(await card(inIt({ status: 'completed' })));
    expect(ended).toContain('Completed');
    expect(ended).not.toContain(texts.budget);
  });

  it('BR-8.2: the join form sends the version it names, and is empty once there is nothing to accept', () => {
    const props = { campaignId: 'c1', version: 3, joined: false };
    const html = renderWithTexts('en', h(JoinForm, { ...props, offer: 'join' }));
    expect(html).toContain('name="terms_version" value="3"');
    expect(words(html)).toContain('version 3');
    expect(html).toContain('name="accept_terms"');
    expect(html).not.toContain('checked=""');
    expect(renderWithTexts('en', h(JoinForm, { ...props, offer: null }))).toBe('');
  });

  const notice = (row: ClipperCampaign, extra: { standing?: ClipperStatus; versions?: ClipperTerms[]; removalReason?: string } = {}) => {
    const standing = extra.standing ?? 'approved';
    return renderServer('en', h(StateNotice, { campaign: row, ...stand(row, standing), standing, versions: extra.versions ?? [], removalReason: extra.removalReason ?? null, now }));
  };
  const version = (number: number, note: string | null): ClipperTerms => ({
    campaign_id: 'c1',
    version: number,
    body_ar: 'نص',
    body_en: null,
    requirements: { hashtags: [], disclosure: false },
    change_note: note,
    published_at: past,
  });

  it('BR-2.12: somebody who missed two versions reads what changed in both', async () => {
    const text = words(await notice(inIt({ current_terms_version: 3 }), { versions: [version(3, 'third note'), version(2, 'second note'), version(1, null)] }));
    expect(text).toContain('Version 3 replaced version 1');
    expect(text.indexOf('second note')).toBeGreaterThan(-1);
    expect(text.indexOf('third note')).toBeGreaterThan(text.indexOf('second note'));
  });

  it('gives the reason of a removal when there is one', async () => {
    const { state } = messages.en.clipperCampaigns.page;
    expect(words(await notice(campaign({ participation: 'removed' }), { removalReason: 'broke the instructions' }))).toContain('broke the instructions');
    const plain = words(await notice(campaign({ participation: 'removed' })));
    expect(plain).toContain(state.removed.title);
    expect(plain).not.toContain(state.reason);
  });

  it('BR-8.4: tells an account on hold from a closed one', async () => {
    const { state } = messages.en.clipperCampaigns.page;
    expect(words(await notice(inIt(), { standing: 'suspended' }))).toContain(state.suspended.title);
    expect(words(await notice(inIt(), { standing: 'banned' }))).toContain(state.banned.title);
  });

  it('offers an applicant the application page, and somebody on hold the reason', async () => {
    for (const kind of ['missing', 'pending', 'rejected'] as const) expect(await renderServer('ar', h(StandingNotice, { kind }))).toContain('href="/clipper/application"');
    const held = await renderServer('en', h(StandingNotice, { kind: 'suspended', reason: 'views under check' }));
    expect(held).toContain('views under check');
    expect(held).not.toContain('<a ');
    expect(words(held)).not.toContain(messages.en.clipperCampaigns.standing.suspended.kept);
  });
});
