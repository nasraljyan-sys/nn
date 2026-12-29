import { describe, expect, it } from 'vitest';
import { nextStepOf } from '@/components/admin-campaigns/next-step';
import { sectionNames, sectionsOf } from '@/components/admin-campaigns/sections';
import type { AgencyRole } from '@/lib/auth/context';
import { agencyOffers, type ActivationBlocker } from '@/lib/campaigns/offers';
import type { CampaignRow, CampaignStatus } from '@/lib/campaigns/types';
import { campaignStatuses } from '@/lib/campaigns/vocabulary';
import { messages } from '@/lib/i18n/messages';

type State = Pick<CampaignRow, 'status' | 'settled_at' | 'pause_requested_at' | 'submissions_closed_at' | 'cover_file_id'>;
const at = '2026-12-23T09:00:00Z';
const row = (status: CampaignStatus, changes: Partial<State> = {}): State => ({ status, settled_at: null, pause_requested_at: null, submissions_closed_at: null, cover_file_id: null, ...changes });
const CM: AgencyRole[] = ['campaign_manager'];
const FN: AgencyRole[] = ['finance'];
const AO: AgencyRole[] = ['agency_owner'];

describe('the next step on the campaign page', () => {
  const next = (campaign: State, roles: AgencyRole[], funded = false, blockers: ActivationBlocker[] = []) =>
    nextStepOf({ campaign, offers: agencyOffers({ campaign, roles, funded }), funded, blockers });

  it('is worded for whoever can take it', () => {
    expect(next(row('approved'), CM, false, ['not_funded'])).toBe('approved');
    expect(next(row('approved'), FN, false, ['not_funded'])).toBe('approved_finance');
    expect(next(row('approved'), AO, false, ['not_funded'])).toBe('approved_finance');
    expect(next(row('completed'), CM, true)).toBe('completed');
    expect(next(row('completed'), FN, true)).toBe('completed_finance');
  });

  it('follows the funding, the start day and the end day of an approved campaign', () => {
    expect(next(row('approved'), CM, true)).toBe('approved_ready');
    expect(next(row('approved'), CM, true, ['not_started'])).toBe('approved_early');
    expect(next(row('approved'), FN, true)).toBe('approved_funded');
    expect(next(row('approved'), CM, false, ['not_funded', 'ended'])).toBe('approved_ended');
  });

  it('puts a waiting pause request before everything else of a running campaign', () => {
    expect(next(row('active'), CM, true)).toBe('active');
    expect(next(row('active', { submissions_closed_at: at }), CM, true)).toBe('active_closed');
    expect(next(row('active', { submissions_closed_at: at, pause_requested_at: at }), CM, true)).toBe('active_pause_requested');
  });

  it('BR-2.10: asks for a settlement only of a campaign cancelled while running', () => {
    expect(next(row('cancelled'), FN, false)).toBe('cancelled');
    expect(next(row('cancelled'), FN, true)).toBe('cancelled_unsettled_finance');
    expect(next(row('cancelled'), CM, true)).toBe('cancelled_unsettled');
    expect(next(row('cancelled', { settled_at: at }), FN, true)).toBe('cancelled');
  });
});

describe('the cards of the campaign page', () => {
  const all = { terms: true, instructions: true, funding: true, run: true };
  const none = { terms: false, instructions: false, funding: false, run: false };
  const cards = (status: CampaignStatus, roles: AgencyRole[], has: typeof all, changes: Partial<State> = {}) =>
    sectionsOf({ status, offers: agencyOffers({ campaign: row(status, changes), roles, funded: has.funding }), has });

  it('follow the state of the campaign', () => {
    expect(cards('draft', CM, none)).toEqual(['request', 'lifecycle', 'content', 'activity']);
    expect(cards('in_review', CM, none)).toEqual(['request', 'terms', 'instructions', 'approval', 'lifecycle', 'content', 'activity']);
    expect(cards('approved', CM, { ...none, terms: true, instructions: true })).toEqual(['request', 'terms', 'instructions', 'funding', 'lifecycle', 'content', 'activity']);
    expect(cards('active', CM, all, { pause_requested_at: at })).toEqual(['pause-request', 'request', 'terms', 'instructions', 'funding', 'lifecycle', 'content', 'participants', 'activity']);
    expect(cards('settled', CM, all)).toEqual(['request', 'terms', 'instructions', 'funding', 'content', 'participants', 'activity']);
  });

  it('offer finance nothing that is not about money', () => {
    for (const status of campaignStatuses) {
      const shown = cards(status, FN, all, { pause_requested_at: status === 'active' ? at : null });
      expect(shown).not.toContain('lifecycle');
      expect(shown).not.toContain('approval');
      expect(shown).not.toContain('pause-request');
    }
  });

  it('of a cancelled campaign are the ones it had reached', () => {
    expect(cards('cancelled', CM, none)).toEqual(['request', 'content', 'activity']);
    expect(cards('cancelled', CM, { ...none, terms: true, instructions: true })).toEqual(['request', 'terms', 'instructions', 'content', 'activity']);
    expect(cards('cancelled', CM, all)).toEqual(['request', 'terms', 'instructions', 'funding', 'content', 'participants', 'activity']);
  });

  it('each have a name in both languages', () => {
    for (const language of ['ar', 'en'] as const) for (const name of sectionNames) expect(messages[language].adminCampaigns.page.nav[name]).toBeTruthy();
  });
});
