import { describe, expect, it } from 'vitest';
import type { AgencyRole } from '@/lib/auth/context';
import {
  accountOffers,
  agencyClipOffers,
  brandClipOffers,
  clipperClipView,
  reasonsFor,
  submitStandingOf,
} from '@/lib/clips/offers';
import { isPast, spanOf } from '@/lib/clips/time';
import type { ClipStatus, ReasonCode, Round } from '@/lib/clips/types';
import { accountStates, clipStatuses, fieldOfCode } from '@/lib/clips/vocabulary';

const now = new Date('2026-12-23T12:00:00Z');
const before = '2026-12-23T11:59:59Z';
const after = '2026-12-23T12:00:01Z';

describe('whether a campaign takes a clip', () => {
  type Row = Parameters<typeof submitStandingOf>[0];
  const open: Row = { status: 'active', starts_at: before, ends_at: after, submissions_closed_at: null, participation: 'joined', accepted_terms_version: 2, current_terms_version: 2 };
  const standing = (change: Partial<Row>) => submitStandingOf({ ...open, ...change }, 'approved', now);

  it('BR-3.1 is open only to an accepted clipper who joined and accepted the version in force', () => {
    expect(standing({})).toBe('open');
    for (const status of ['applied', 'suspended', 'banned'] as const) expect(submitStandingOf(open, status, now), status).toBe('on_hold');
    for (const participation of [null, 'left', 'removed'] as const) expect(standing({ participation }), String(participation)).toBe('not_joined');
    for (const accepted of [1, 3, null]) expect(standing({ accepted_terms_version: accepted }), String(accepted)).toBe('terms_outdated');
  });

  it('BR-2.5 BR-2.7 BR-2.13 is closed while paused, outside its days, and once its budget share is reached', () => {
    expect(standing({ status: 'paused' })).toBe('paused');
    for (const status of ['approved', 'completed', 'cancelled', 'settled'] as const) expect(standing({ status }), status).toBe('ended');
    expect(standing({ ends_at: now.toISOString() })).toBe('ended');
    expect(standing({ starts_at: after })).toBe('ended');
    expect(standing({ starts_at: now.toISOString() })).toBe('open');
    expect(standing({ submissions_closed_at: before })).toBe('closed');
  });

  it('gives the first reason in the order of the command', () => {
    const all: Partial<Row> = { participation: 'left', status: 'paused', ends_at: before, submissions_closed_at: before, accepted_terms_version: 1 };
    expect(submitStandingOf({ ...open, ...all }, 'suspended', now)).toBe('on_hold');
    expect(standing(all)).toBe('not_joined');
    expect(standing({ ...all, participation: 'joined' })).toBe('paused');
    expect(standing({ ...all, participation: 'joined', status: 'active' })).toBe('ended');
    expect(standing({ ...all, participation: 'joined', status: 'active', ends_at: after })).toBe('closed');
    expect(standing({ ...all, participation: 'joined', status: 'active', ends_at: after, submissions_closed_at: null })).toBe('terms_outdated');
  });
});

describe('BR-3.6 how a clip stands for its clipper', () => {
  const round = (by_system: boolean): Round => ({
    at: before, side: by_system ? 'system' : 'agency', decision: 'reject', reason_code: null, reason_label_ar: null, reason_label_en: null, note: null, by_name: null, by_system,
  });
  const view = (status: ClipStatus, fix_deadline: string | null = null, rounds: Round[] = []) => clipperClipView({ clip: { status, fix_deadline }, rounds }, now);

  it('tells time left from time passed, and a rejection from a time that ran out', () => {
    expect(view('submitted')).toBe('waiting');
    expect(view('in_review')).toBe('in_review');
    expect(view('needs_changes', after)).toBe('fix');
    expect(view('needs_changes', now.toISOString())).toBe('fix_passed');
    expect(view('rejected', null, [round(false)])).toBe('rejected');
    expect(view('rejected', null, [round(false), round(true)])).toBe('expired');
    for (const status of ['approved', 'suspended', 'reversed'] as const) expect(view(status)).toBe(status);
  });
});

describe('what each side is offered on a clip', () => {
  const agency = (status: ClipStatus, roles: AgencyRole[], startedByMe = false, startedByName: string | null = null) => agencyClipOffers({ status, startedByMe, startedByName, roles });
  const decisions = ['approve', 'request_changes', 'reject'];

  it('the agency decides a clip that waits, whoever started its review', () => {
    for (const role of ['reviewer', 'campaign_manager', 'agency_owner'] as const) {
      expect(agency('submitted', [role]), role).toEqual(['start_review', ...decisions]);
      expect(agency('in_review', [role]), role).toEqual(['take', ...decisions]);
      expect(agency('in_review', [role], false, 'Somebody'), role).toEqual(decisions);
      expect(agency('in_review', [role], true, null), role).toEqual(decisions);
      for (const status of clipStatuses.filter((value) => value !== 'submitted' && value !== 'in_review')) expect(agency(status, [role]), `${role} ${status}`).toEqual([]);
    }
    for (const role of ['finance', 'community'] as const) for (const status of clipStatuses) expect(agency(status, [role]), `${role} ${status}`).toEqual([]);
  });

  it('BR-3.7 the client gives an opinion where the campaign asks for one, until the agency decides', () => {
    const owner = { roles: ['brand_owner' as const], permissions: {} };
    const reviews = { roles: ['brand_member' as const], permissions: { review_clips: true } };
    const reads = { roles: ['brand_member' as const], permissions: { request_campaign: true } };
    for (const status of clipStatuses) {
      const waits = status === 'submitted' || status === 'in_review';
      for (const brand of [owner, reviews]) {
        expect(brandClipOffers({ status, client_can_review: true }, brand), status).toEqual(waits ? ['approve', 'reject'] : []);
        expect(brandClipOffers({ status, client_can_review: false }, brand), status).toEqual([]);
      }
      expect(brandClipOffers({ status, client_can_review: true }, reads), status).toEqual([]);
    }
  });

  it('BR-3.5 the reasons are the active ones that fit the decision and the side, never the one of the expiry', () => {
    const reason = (code: string, kind: ReasonCode['kind'], sort: number, active = true): ReasonCode => ({ code, kind, sort, active, label_ar: code, label_en: code });
    const codes = [reason('X1', 'fraud', 100), reason('R1', 'reject', 40), reason('R6', 'reject', 90), reason('F1', 'fixable', 10), reason('F2', 'fixable', 20, false), reason('R2', 'reject', 50, false)];
    const names = (...args: [Parameters<typeof reasonsFor>[0], Parameters<typeof reasonsFor>[1]]) => reasonsFor(...args, codes).map(({ code }) => code);
    expect(names('request_changes', 'agency')).toEqual(['F1']);
    expect(names('reject', 'agency')).toEqual(['R1', 'X1']);
    expect(names('reject', 'brand')).toEqual(['R1']);
    expect(names('request_changes', 'brand')).toEqual([]);
    expect(names('approve', 'agency')).toEqual([]);
  });
});

describe('BR-3.3 what a clipper is offered on an account', () => {
  it('a check while it is not verified and none is pending; removal while no clip used it, even on hold', () => {
    for (const state of accountStates) {
      const asks = state === 'unverified' || state === 'refused';
      expect(accountOffers({ state, in_use: false }, 'approved'), state).toEqual(asks ? ['request_check', 'remove'] : ['remove']);
      expect(accountOffers({ state, in_use: true }, 'approved'), state).toEqual(asks ? ['request_check'] : []);
      expect(accountOffers({ state, in_use: false }, 'suspended'), state).toEqual(['remove']);
    }
  });
});

describe('small helpers of the clip screens', () => {
  it('names the field of the submit form a refusal is about', () => {
    for (const code of ['CLIP_LINK_INVALID', 'CLIP_LINK_SHORT', 'CLIP_LINK_UNSUPPORTED', 'CLIP_DUPLICATE', 'PLATFORM_NOT_IN_CAMPAIGN'] as const) expect(fieldOfCode(code), code).toBe('url');
    for (const code of ['ACCOUNT_NOT_VERIFIED', 'ACCOUNT_MISMATCH'] as const) expect(fieldOfCode(code), code).toBe('social_account_id');
    for (const code of ['NOT_JOINED', 'SUBMISSIONS_CLOSED', 'TERMS_OUTDATED'] as const) expect(fieldOfCode(code), code).toBe('campaign_id');
    for (const code of ['RATE_LIMITED', 'NOT_FOUND', 'CLIPPER_NOT_APPROVED'] as const) expect(fieldOfCode(code), code).toBeNull();
  });

  it('counts a span in its largest whole unit', () => {
    const span = (minutes: number) => spanOf(now, new Date(now.getTime() + minutes * 60_000));
    expect(span(72 * 60)).toEqual({ unit: 'days', count: 3 });
    expect(span(47 * 60 + 59)).toEqual({ unit: 'days', count: 1 });
    expect(span(23 * 60 + 59)).toEqual({ unit: 'hours', count: 23 });
    expect(span(59.9)).toEqual({ unit: 'minutes', count: 59 });
    for (const minutes of [0.5, 0, -10]) expect(span(minutes), String(minutes)).toEqual({ unit: 'minutes', count: 1 });
    expect(isPast(before, now)).toBe(true);
    expect(isPast(now, now)).toBe(true);
    expect(isPast(after, now)).toBe(false);
  });
});
