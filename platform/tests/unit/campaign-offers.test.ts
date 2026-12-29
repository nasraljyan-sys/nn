import { describe, expect, it } from 'vitest';
import type { AgencyRole, BrandMembership } from '@/lib/auth/context';
import {
  activationBlockers,
  agencyOfferNames,
  agencyOffers,
  brandOfferNames,
  brandOffers,
  clipperOffers,
  clipperViewOf,
  clipperViews,
  fundingStateOf,
  missingForApproval,
  missingForSubmit,
  takesContent,
  type AgencyOffer,
  type BrandOffer,
  type ClipperView,
} from '@/lib/campaigns/offers';
import type { CampaignStatus, ClipperStatus, Funding, ParticipantStatus } from '@/lib/campaigns/types';
import { campaignStatuses } from '@/lib/campaigns/vocabulary';

// The table of the brief (A.3), written out by hand: state × persona → what is offered.

const sorted = <T extends string>(list: readonly T[]): T[] => [...list].sort();

// ── The agency ───────────────────────────────────────────────────────────────

const AO: AgencyRole[] = ['agency_owner'];
const CM: AgencyRole[] = ['campaign_manager'];
const FN: AgencyRole[] = ['finance'];
const CY: AgencyRole[] = ['community'];
const RV: AgencyRole[] = ['reviewer'];

const content: AgencyOffer[] = ['add_content', 'remove_content', 'toggle_content', 'set_cover'];

function agency(status: CampaignStatus, roles: AgencyRole[], options: { funded?: boolean; settled?: boolean; pauseRequested?: boolean; cover?: boolean } = {}) {
  return agencyOffers({
    campaign: {
      status,
      settled_at: options.settled ? '2026-12-20T10:00:00Z' : null,
      pause_requested_at: options.pauseRequested ? '2026-12-20T10:00:00Z' : null,
      cover_file_id: options.cover ? 'f1' : null,
    },
    roles,
    funded: options.funded ?? false,
  });
}

describe('what the agency is offered', () => {
  it('draft: the campaign manager edits, manages content, sends for review or cancels; finance only reads', () => {
    const expected = sorted<AgencyOffer>(['edit_draft', 'submit', 'cancel', ...content]);
    expect(sorted(agency('draft', CM))).toEqual(expected);
    expect(sorted(agency('draft', AO))).toEqual(expected);
    expect(agency('draft', FN)).toEqual([]);
  });

  it('in review: return, terms, first instructions, approve, content, cancel', () => {
    const expected = sorted<AgencyOffer>(['return', 'set_terms', 'publish_first', 'approve', 'cancel', ...content]);
    expect(sorted(agency('in_review', CM))).toEqual(expected);
    expect(sorted(agency('in_review', AO))).toEqual(expected);
    expect(agency('in_review', FN)).toEqual([]);
  });

  it('approved: the manager publishes, activates, cancels; finance records and confirms the funding', () => {
    const manager = sorted<AgencyOffer>(['publish_next', 'activate', 'cancel', ...content]);
    expect(sorted(agency('approved', CM))).toEqual(manager);
    expect(sorted(agency('approved', FN))).toEqual(sorted<AgencyOffer>(['record_funding', 'confirm_funding']));
    expect(sorted(agency('approved', AO))).toEqual(sorted<AgencyOffer>([...manager, 'record_funding', 'confirm_funding']));
  });

  it('approved and funded: nothing is left to record or confirm', () => {
    expect(agency('approved', FN, { funded: true })).toEqual([]);
    expect(sorted(agency('approved', AO, { funded: true }))).toEqual(sorted<AgencyOffer>(['publish_next', 'activate', 'cancel', ...content]));
    expect(sorted(agency('approved', CM, { funded: true }))).toEqual(sorted<AgencyOffer>(['publish_next', 'activate', 'cancel', ...content]));
  });

  it('active: pause, complete, a new version, content, removing a participant; cancelling is the owner alone', () => {
    const manager = sorted<AgencyOffer>(['pause', 'complete', 'publish_next', 'remove_participant', ...content]);
    expect(sorted(agency('active', CM, { funded: true }))).toEqual(manager);
    expect(sorted(agency('active', AO, { funded: true }))).toEqual(sorted<AgencyOffer>([...manager, 'cancel']));
    expect(agency('active', FN, { funded: true })).toEqual([]);
    expect(agency('active', CM, { funded: true })).not.toContain('cancel');
  });

  it('active with a pause request: the manager is offered to answer it', () => {
    expect(agency('active', CM, { pauseRequested: true })).toContain('answer_pause_request');
    expect(agency('active', AO, { pauseRequested: true })).toContain('answer_pause_request');
    expect(agency('active', CM)).not.toContain('answer_pause_request');
    expect(agency('active', FN, { pauseRequested: true })).toEqual([]);
    // A request is answered on a running campaign only.
    expect(agency('paused', CM, { pauseRequested: true })).not.toContain('answer_pause_request');
  });

  it('paused: resume, complete, a new version, content, removing a participant; cancelling is the owner alone', () => {
    const manager = sorted<AgencyOffer>(['resume', 'complete', 'publish_next', 'remove_participant', ...content]);
    expect(sorted(agency('paused', CM, { funded: true }))).toEqual(manager);
    expect(sorted(agency('paused', AO, { funded: true }))).toEqual(sorted<AgencyOffer>([...manager, 'cancel']));
    expect(agency('paused', FN, { funded: true })).toEqual([]);
  });

  it('completed: finance settles; the manager only reads', () => {
    expect(agency('completed', FN, { funded: true })).toEqual(['settle']);
    expect(agency('completed', AO, { funded: true })).toEqual(['settle']);
    expect(agency('completed', CM, { funded: true })).toEqual([]);
  });

  it('cancelled: settled only when it was cancelled while running, and only once', () => {
    expect(agency('cancelled', FN, { funded: true })).toEqual(['settle']);
    expect(agency('cancelled', AO, { funded: true })).toEqual(['settle']);
    expect(agency('cancelled', CM, { funded: true })).toEqual([]);
    // Cancelled before it ran: it was refunded on the spot and is no longer funded.
    expect(agency('cancelled', FN, { funded: false })).toEqual([]);
    expect(agency('cancelled', AO, { funded: false })).toEqual([]);
    // Already settled: it stays cancelled, and there is nothing more to do.
    expect(agency('cancelled', FN, { funded: true, settled: true })).toEqual([]);
    expect(agency('cancelled', AO, { funded: true, settled: true })).toEqual([]);
  });

  it('settled: nothing, for anyone', () => {
    for (const roles of [AO, CM, FN]) expect(agency('settled', roles, { funded: true, settled: true })).toEqual([]);
  });

  it('a cover: taken away by the manager in every state, also when the campaign takes no more content', () => {
    for (const status of campaignStatuses) {
      expect(agency(status, CM, { cover: true }), status).toContain('remove_cover');
      expect(agency(status, CM), status).not.toContain('remove_cover');
      expect(agency(status, FN, { cover: true }), status).not.toContain('remove_cover');
      expect(agency(status, CM, { cover: true }).includes('set_cover'), status).toBe(takesContent(status));
    }
  });

  it('offers nothing to roles that have no part in a campaign', () => {
    for (const status of campaignStatuses) {
      for (const roles of [CY, RV, []]) {
        expect(agency(status, roles, { funded: true, pauseRequested: true, cover: true }), `${status} ${roles.join()}`).toEqual([]);
      }
    }
  });

  it('adds the rights of two roles held by one person', () => {
    const both: AgencyRole[] = ['campaign_manager', 'finance'];
    expect(sorted(agency('approved', both))).toEqual(sorted(agency('approved', AO)));
    // Cancelling a running campaign stays with the owner, whatever else someone holds.
    expect(agency('active', both)).not.toContain('cancel');
    expect(agency('paused', both)).not.toContain('cancel');
  });

  it('answers in one fixed order, and only with names it knows', () => {
    for (const status of campaignStatuses) {
      const offers = agency(status, AO, { funded: status !== 'approved', pauseRequested: true });
      expect(offers, status).toEqual(agencyOfferNames.filter((name) => offers.includes(name)));
      expect(new Set(offers).size, status).toBe(offers.length);
    }
  });

  it('takes content until the campaign is over', () => {
    for (const status of ['draft', 'in_review', 'approved', 'active', 'paused'] as const) expect(takesContent(status), status).toBe(true);
    for (const status of ['completed', 'cancelled', 'settled'] as const) expect(takesContent(status), status).toBe(false);
    for (const status of ['completed', 'cancelled', 'settled'] as const) {
      for (const offer of content) expect(agency(status, AO, { funded: true }), status).not.toContain(offer);
    }
  });
});

// ── The client ───────────────────────────────────────────────────────────────

type Brand = Pick<BrandMembership, 'roles' | 'permissions'>;
const BO: Brand = { roles: ['brand_owner'], permissions: {} };
const BR: Brand = { roles: ['brand_member'], permissions: { request_campaign: true } };
const BM: Brand = { roles: ['brand_member'], permissions: {} };
const BB: Brand = { roles: ['brand_member'], permissions: { view_billing: true } };

const client = (status: CampaignStatus, brand: Brand, pauseRequested = false) =>
  brandOffers({ campaign: { status, pause_requested_at: pauseRequested ? '2026-12-20T10:00:00Z' : null }, brand });

describe('what the client is offered', () => {
  const requester: Record<CampaignStatus, BrandOffer[]> = {
    draft: ['edit_draft', 'submit', 'add_content', 'remove_content', 'cancel'],
    in_review: ['add_content', 'cancel'],
    // BR-2.9: whoever asked for the campaign may cancel it until it starts running.
    approved: ['add_content', 'cancel'],
    active: ['add_content', 'request_pause'],
    paused: ['add_content'],
    completed: [],
    cancelled: [],
    settled: [],
  };
  const fundingFrom: CampaignStatus[] = ['approved', 'active', 'paused', 'completed', 'cancelled', 'settled'];

  it('a member who may request campaigns acts on them, state by state', () => {
    for (const status of campaignStatuses) expect(sorted(client(status, BR)), status).toEqual(sorted(requester[status]));
  });

  it('the owner does the same and sees the funding from approval on', () => {
    for (const status of campaignStatuses) {
      const expected = fundingFrom.includes(status) ? [...requester[status], 'see_funding' as const] : requester[status];
      expect(sorted(client(status, BO)), status).toEqual(sorted(expected));
    }
  });

  it('a member without a permission is offered nothing', () => {
    for (const status of campaignStatuses) expect(client(status, BM, true), status).toEqual([]);
  });

  it('a member who sees billing is shown the funding and offered no action', () => {
    for (const status of campaignStatuses) {
      expect(client(status, BB), status).toEqual(fundingFrom.includes(status) ? ['see_funding'] : []);
    }
  });

  it('removes content from a draft only', () => {
    for (const status of campaignStatuses) {
      expect(client(status, BO).includes('remove_content'), status).toBe(status === 'draft');
    }
  });

  it('does not offer cancelling once the campaign runs or is over', () => {
    for (const status of ['active', 'paused', 'completed', 'cancelled', 'settled'] as const) {
      expect(client(status, BO), status).not.toContain('cancel');
    }
  });

  it('hides the pause request while one is pending, and never offers it off a running campaign', () => {
    expect(client('active', BO)).toContain('request_pause');
    expect(client('active', BO, true)).not.toContain('request_pause');
    expect(client('active', BR, true)).not.toContain('request_pause');
    for (const status of campaignStatuses.filter((value) => value !== 'active')) {
      expect(client(status, BO), status).not.toContain('request_pause');
    }
  });

  it('answers in one fixed order', () => {
    for (const status of campaignStatuses) {
      const offers = client(status, BO);
      expect(offers, status).toEqual(brandOfferNames.filter((name) => offers.includes(name)));
    }
  });
});

// ── The clipper ──────────────────────────────────────────────────────────────

const NOW = new Date('2026-12-23T09:00:00Z');
const LATER = '2027-01-31T20:59:59Z';
const EARLIER = '2026-12-22T20:59:59Z';

function row(change: {
  status?: CampaignStatus;
  participation?: ParticipantStatus | null;
  accepted?: number | null;
  current?: number | null;
  closed?: boolean;
  ends?: string | null;
}) {
  return {
    status: change.status ?? 'active',
    participation: change.participation ?? null,
    accepted_terms_version: change.accepted ?? null,
    current_terms_version: change.current === undefined ? 1 : change.current,
    submissions_closed_at: change.closed ? '2026-12-21T10:00:00Z' : null,
    ends_at: change.ends === undefined ? LATER : change.ends,
  };
}
const view = (change: Parameters<typeof row>[0], standing: ClipperStatus = 'approved') => clipperViewOf({ row: row(change), standing, now: NOW });
const offered = (change: Parameters<typeof row>[0], standing: ClipperStatus = 'approved') => {
  const state = row(change);
  return clipperOffers(clipperViewOf({ row: state, standing, now: NOW }), state, NOW);
};

describe('how a campaign stands for a clipper', () => {
  it('an account that is not approved hides everything else', () => {
    for (const standing of ['applied', 'suspended', 'banned'] as const) {
      expect(view({}, standing), standing).toBe('suspended');
      expect(view({ participation: 'joined', accepted: 1 }, standing), standing).toBe('suspended');
      expect(view({ participation: 'removed' }, standing), standing).toBe('suspended');
      expect(view({ status: 'completed', participation: 'joined', accepted: 1 }, standing), standing).toBe('suspended');
    }
  });

  it('a removal outlives the end of the campaign', () => {
    expect(view({ participation: 'removed' })).toBe('removed');
    expect(view({ participation: 'removed', status: 'paused' })).toBe('removed');
    expect(view({ participation: 'removed', status: 'completed' })).toBe('removed');
    expect(view({ participation: 'removed', status: 'settled' })).toBe('removed');
  });

  it('a campaign that is completed or settled has ended, for whoever was in it', () => {
    for (const status of ['completed', 'settled'] as const) {
      expect(view({ status, participation: 'joined', accepted: 1 }), status).toBe('ended');
      expect(view({ status, participation: 'joined', accepted: 1, current: 2 }), status).toBe('ended');
      expect(view({ status, participation: 'left', accepted: 1 }), status).toBe('ended');
      expect(view({ status }), status).toBe('ended');
    }
  });

  it('someone who is in has joined, or is told the instructions changed', () => {
    expect(view({ participation: 'joined', accepted: 1, current: 1 })).toBe('joined');
    expect(view({ participation: 'joined', accepted: 2, current: 2, status: 'paused' })).toBe('joined');
    expect(view({ participation: 'joined', accepted: 1, current: 2 })).toBe('terms_changed');
    expect(view({ participation: 'joined', accepted: 1, current: 3, status: 'paused' })).toBe('terms_changed');
    expect(view({ participation: 'joined', accepted: null, current: 1 })).toBe('terms_changed');
    // No version to be behind of.
    expect(view({ participation: 'joined', accepted: 1, current: null })).toBe('joined');
    // Being in outlasts the closing of submissions and the end day: only completion ends it.
    expect(view({ participation: 'joined', accepted: 1, closed: true })).toBe('joined');
    expect(view({ participation: 'joined', accepted: 1, ends: EARLIER })).toBe('joined');
  });

  it('someone who left is told so, whatever changed since', () => {
    expect(view({ participation: 'left', accepted: 1 })).toBe('left');
    expect(view({ participation: 'left', accepted: 1, current: 2 })).toBe('left');
    expect(view({ participation: 'left', accepted: 1, closed: true })).toBe('left');
  });

  it('a newcomer sees it open, or closed once submissions closed or the end day passed', () => {
    expect(view({})).toBe('open');
    expect(view({ closed: true })).toBe('closed');
    expect(view({ ends: EARLIER })).toBe('closed');
    expect(view({ ends: NOW.toISOString() })).toBe('closed');
    expect(view({ ends: null })).toBe('open');
  });

  it('always answers with one of the eight views', () => {
    const seen = new Set<ClipperView>();
    for (const standing of ['applied', 'approved', 'suspended', 'banned'] as const) {
      for (const status of ['active', 'paused', 'completed', 'settled'] as const) {
        for (const participation of [null, 'joined', 'left', 'removed'] as const) {
          for (const current of [1, 2]) {
            for (const closed of [false, true]) seen.add(view({ status, participation, accepted: 1, current, closed }, standing));
          }
        }
      }
    }
    expect(sorted([...seen])).toEqual(sorted(clipperViews));
  });
});

describe('what a clipper is offered', () => {
  it('open: join', () => {
    expect(offered({})).toEqual(['join']);
  });

  it('closed, removed, ended, on hold: nothing', () => {
    expect(offered({ closed: true })).toEqual([]);
    expect(offered({ ends: EARLIER })).toEqual([]);
    expect(offered({ participation: 'removed' })).toEqual([]);
    expect(offered({ status: 'completed', participation: 'joined', accepted: 1 })).toEqual([]);
    expect(offered({ status: 'settled', participation: 'joined', accepted: 1 })).toEqual([]);
    for (const standing of ['applied', 'suspended', 'banned'] as const) {
      expect(offered({}, standing), standing).toEqual([]);
      expect(offered({ participation: 'joined', accepted: 1 }, standing), standing).toEqual([]);
    }
  });

  it('joined: leave and download, also while the campaign is paused', () => {
    expect(sorted(offered({ participation: 'joined', accepted: 1 }))).toEqual(['download', 'leave']);
    expect(sorted(offered({ participation: 'joined', accepted: 1, status: 'paused' }))).toEqual(['download', 'leave']);
    expect(sorted(offered({ participation: 'joined', accepted: 1, closed: true }))).toEqual(['download', 'leave']);
  });

  it('instructions changed: accept the new version, leave, download', () => {
    expect(sorted(offered({ participation: 'joined', accepted: 1, current: 2 }))).toEqual(['accept_new_version', 'download', 'leave']);
    expect(sorted(offered({ participation: 'joined', accepted: 1, current: 2, status: 'paused' }))).toEqual(['accept_new_version', 'download', 'leave']);
    expect(sorted(offered({ participation: 'joined', accepted: 1, current: 2, closed: true }))).toEqual(['accept_new_version', 'download', 'leave']);
    // The database accepts nothing once the end day has passed.
    expect(sorted(offered({ participation: 'joined', accepted: 1, current: 2, ends: EARLIER }))).toEqual(['download', 'leave']);
  });

  it('left: join again only while the campaign is active and open', () => {
    expect(offered({ participation: 'left', accepted: 1 })).toEqual(['join']);
    expect(offered({ participation: 'left', accepted: 1, status: 'paused' })).toEqual([]);
    expect(offered({ participation: 'left', accepted: 1, closed: true })).toEqual([]);
    expect(offered({ participation: 'left', accepted: 1, ends: EARLIER })).toEqual([]);
  });

  it('reads the clock itself when it is not given one', () => {
    expect(clipperOffers('open', row({ ends: '2999-01-01T00:00:00Z' }))).toEqual(['join']);
    expect(clipperOffers('open', row({ ends: '2000-01-01T00:00:00Z' }))).toEqual([]);
  });
});

// ── What is still missing ────────────────────────────────────────────────────

describe('what a draft lacks before it is sent for review', () => {
  const raw = [{ kind: 'raw' as const }];

  it('lists the words in the database\u2019s order', () => {
    expect(missingForSubmit({ objective: null, requested_budget: null }, [])).toEqual(['objective', 'requested_budget', 'raw_content']);
    expect(missingForSubmit({ objective: 'Reach', requested_budget: null }, [])).toEqual(['requested_budget', 'raw_content']);
    expect(missingForSubmit({ objective: null, requested_budget: 500_000 }, raw)).toEqual(['objective']);
    expect(missingForSubmit({ objective: 'Reach', requested_budget: 500_000 }, raw)).toEqual([]);
  });

  it('asks for raw footage: a brief or brand assets do not count', () => {
    expect(missingForSubmit({ objective: 'Reach', requested_budget: 500_000 }, [{ kind: 'brief' }, { kind: 'brand' }, { kind: 'other' }])).toEqual(['raw_content']);
    expect(missingForSubmit({ objective: 'Reach', requested_budget: 500_000 }, [{ kind: 'brief' }, { kind: 'raw' }])).toEqual([]);
  });
});

describe('what a campaign in review lacks before it is approved', () => {
  const complete = {
    pricing_model: 'cpm' as const,
    rewards_budget: 2_000_000,
    fee_amount: 300_000,
    starts_at: '2026-12-25T00:00:00+03:00',
    ends_at: '2027-01-25T23:59:59+03:00',
    current_terms_version: 1,
  };

  it('nothing, once the terms are set and a version is published', () => {
    expect(missingForApproval(complete, [{ version: 1 }])).toEqual([]);
  });

  it('the commercial terms, while any of the five is unset', () => {
    for (const key of ['pricing_model', 'rewards_budget', 'fee_amount', 'starts_at', 'ends_at'] as const) {
      expect(missingForApproval({ ...complete, [key]: null }, [{ version: 1 }]), key).toEqual(['commercial_terms']);
    }
    // A fee of zero is a fee.
    expect(missingForApproval({ ...complete, fee_amount: 0 }, [{ version: 1 }])).toEqual([]);
  });

  it('the instructions, while no version exists; both, in the database\u2019s order', () => {
    expect(missingForApproval({ ...complete, current_terms_version: null }, [])).toEqual(['instructions']);
    expect(missingForApproval(complete, [])).toEqual(['instructions']);
    expect(missingForApproval({ ...complete, pricing_model: null, current_terms_version: null }, [])).toEqual(['commercial_terms', 'instructions']);
  });
});

describe('why an approved campaign cannot be activated yet', () => {
  const campaign = { rewards_budget: 2_000_000, starts_at: '2026-12-20T21:00:00Z', ends_at: '2027-01-25T20:59:59Z' };
  const funded = { funded: true, budget_balance: 2_000_000 };

  it('nothing stands in the way of a funded campaign inside its dates', () => {
    expect(activationBlockers(campaign, funded, NOW)).toEqual([]);
  });

  it('funding: confirmed, and the whole rewards budget in the campaign\u2019s account', () => {
    expect(activationBlockers(campaign, null, NOW)).toEqual(['not_funded']);
    expect(activationBlockers(campaign, { funded: false, budget_balance: 0 }, NOW)).toEqual(['not_funded']);
    expect(activationBlockers(campaign, { funded: true, budget_balance: 1_999_999 }, NOW)).toEqual(['not_funded']);
    expect(activationBlockers(campaign, { funded: true, budget_balance: 2_500_000 }, NOW)).toEqual([]);
  });

  it('a start day that has not arrived', () => {
    expect(activationBlockers({ ...campaign, starts_at: '2026-12-23T21:00:00Z' }, funded, NOW)).toEqual(['not_started']);
    expect(activationBlockers({ ...campaign, starts_at: NOW.toISOString() }, funded, NOW)).toEqual([]);
    expect(activationBlockers({ ...campaign, starts_at: null }, funded, NOW)).toEqual(['not_started']);
  });

  it('an end day that has passed', () => {
    expect(activationBlockers({ ...campaign, ends_at: EARLIER }, funded, NOW)).toEqual(['ended']);
    expect(activationBlockers({ ...campaign, ends_at: NOW.toISOString() }, funded, NOW)).toEqual(['ended']);
  });

  it('everything at once, in the order the database checks', () => {
    expect(activationBlockers({ rewards_budget: 2_000_000, starts_at: '2026-12-01T21:00:00Z', ends_at: EARLIER }, null, NOW)).toEqual(['not_funded', 'ended']);
    expect(activationBlockers({ rewards_budget: 2_000_000, starts_at: '2026-12-24T21:00:00Z', ends_at: '2027-01-25T20:59:59Z' }, null, NOW)).toEqual([
      'not_funded',
      'not_started',
    ]);
  });
});

describe('where the money for a campaign stands', () => {
  const due = { rewards: 2_000_000, fee: 300_000, vat: 45_000, total: 2_345_000, vat_base: 'fee_only' as const, vat_rate: 15 };
  const funding = (change: Partial<Funding>): Funding => ({
    due,
    funded: false,
    received: 0,
    client_balance: 0,
    budget_balance: 0,
    refundable: 0,
    simulated: true,
    ...change,
  });

  it('none: no terms yet, or no answer at all', () => {
    expect(fundingStateOf(null)).toBe('none');
    expect(fundingStateOf(funding({ due: null }))).toBe('none');
  });

  it('awaiting: an amount is due and nothing arrived', () => {
    expect(fundingStateOf(funding({}))).toBe('awaiting');
  });

  it('partial: something arrived for this campaign, and the client\u2019s balance does not cover the total', () => {
    expect(fundingStateOf(funding({ received: 1_000_000, client_balance: 1_000_000 }))).toBe('partial');
    // Received in full, but part of the client's balance went to another campaign since.
    expect(fundingStateOf(funding({ received: 2_345_000, client_balance: 2_344_999 }))).toBe('partial');
  });

  it('ready: the client\u2019s balance covers the total, the very question asked at confirmation', () => {
    expect(fundingStateOf(funding({ received: 2_345_000, client_balance: 2_345_000 }))).toBe('ready');
    expect(fundingStateOf(funding({ received: 0, client_balance: 5_000_000 }))).toBe('ready');
  });

  it('funded: confirmed, whatever the balances say afterwards', () => {
    expect(fundingStateOf(funding({ funded: true, received: 2_345_000, client_balance: 0, budget_balance: 2_000_000 }))).toBe('funded');
  });
});
