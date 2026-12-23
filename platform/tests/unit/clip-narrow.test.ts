import { describe, expect, it } from 'vitest';
import {
  brandClipOf,
  clipCountsOf,
  clipDetailOf,
  myAccountOf,
  myClipOf,
  queueItemOf,
  queuedAccountOf,
  reasonCodeOf,
  submittedOf,
} from '@/lib/clips/narrow';

// What the database answers is looked at, never trusted: without something the shape needs
// the whole answer is null, and nothing outside the shape is passed on.

const AT = '2026-12-23T09:00:00+00:00';
const clipRow = { clip_id: 'c1', status: 'in_review', platform: 'tiktok', url: 'https://www.tiktok.com/@a/video/7', handle: 'a', campaign_id: 'k1', campaign_title_ar: 'T', campaign_title_en: null, submitted_at: AT, waiting_since: AT };
const queueRow = {
  ...clipRow, campaign_code: 'CM-1', clipper_name: 'N', resubmission_count: 0, review_started_at: null, review_started_by_name: null, review_started_by_me: false,
  fix_deadline: null, decided_at: null, client_can_review: true, opinion: 'approve', reason_code: null,
};
const accountRow = { account_id: 'a1', platform: 'x', handle: 'a', profile_url: 'https://x.com/a' };

/** Every shape: a good answer, the keys it cannot do without, and those that may be missing. */
const shapes: [string, (value: unknown) => unknown, Record<string, unknown>, string[]][] = [
  ['queueItemOf', queueItemOf, queueRow, ['campaign_title_en', 'review_started_at', 'review_started_by_name', 'fix_deadline', 'decided_at', 'opinion', 'reason_code']],
  ['myClipOf', myClipOf, { ...clipRow, fix_deadline: AT, decided_at: null, reason_code: 'F1' }, ['campaign_title_en', 'fix_deadline', 'decided_at', 'reason_code']],
  ['brandClipOf', brandClipOf, { ...clipRow, client_can_review: true, decided_at: null, reason_code: null, opinion: null, awaiting_opinion: true }, ['campaign_title_en', 'decided_at', 'reason_code', 'opinion']],
  ['queuedAccountOf', queuedAccountOf, { ...accountRow, clipper_name: 'N', verification_code: 'CM-ABC123', check_requested_at: AT, clipper_accounts: 2 }, ['verification_code']],
  [
    'myAccountOf', myAccountOf,
    { ...accountRow, state: 'refused', verification_code: 'CM-ABC123', check_note: 'n', check_requested_at: AT, checked_at: AT, verified_at: null, in_use: false, created_at: AT },
    ['verification_code', 'check_note', 'check_requested_at', 'checked_at', 'verified_at'],
  ],
  ['reasonCodeOf', reasonCodeOf, { code: 'R1', kind: 'reject', label_ar: 'A', label_en: 'E', active: true, sort: 40 }, []],
  ['clipCountsOf', clipCountsOf, { total: 3, waiting: 1, needs_changes: 0, approved: 1, rejected: 1, awaiting_opinion: 0 }, []],
  ['submittedOf', submittedOf, { clip_id: 'c1', platform: 'x', url: 'https://x.com/a/status/1' }, []],
];

describe('an answer about clips or accounts', () => {
  it.each(shapes)('%s reads a good answer, passes on nothing else, and is null without what it needs', (_name, read, good, mayBeNull) => {
    expect(read({ ...good, secret: 'x' })).toEqual(good);
    for (const key of Object.keys(good)) {
      for (const broken of [undefined, null, {}]) {
        const answer = read({ ...good, [key]: broken });
        if (mayBeNull.includes(key)) expect(answer, key).toEqual({ ...good, [key]: null });
        else expect(answer, key).toBeNull();
      }
    }
    for (const nothing of [null, undefined, '', 7, [good]]) expect(read(nothing)).toBeNull();
  });

  it('knows its words: another state, platform or opinion is not one', () => {
    expect(queueItemOf({ ...queueRow, status: 'archived' })).toBeNull();
    expect(queueItemOf({ ...queueRow, platform: 'facebook' })).toBeNull();
    expect(queueItemOf({ ...queueRow, opinion: 'request_changes' })?.opinion).toBeNull();
    expect(clipCountsOf({ total: 1.5, waiting: 0, needs_changes: 0, approved: 0, rejected: 0, awaiting_opinion: 0 })).toBeNull();
  });
});

describe('one clip', () => {
  const instructions = { campaign_id: 'k1', version: 2, body_ar: 'B', body_en: null, requirements: { hashtags: ['#a'], disclosure: true }, change_note: null, published_at: AT };
  const round = { at: AT, side: 'agency', decision: 'request_changes', reason_code: 'F1', reason_label_ar: 'A', reason_label_en: 'E', note: 'n', by_name: null, by_system: false };
  const common = {
    clip: { id: 'c1', status: 'needs_changes', platform: 'x', url: 'https://x.com/a/status/1', submitted_at: AT, resubmitted_at: null, resubmission_count: 0, fix_deadline: AT, decided_at: null, terms_version: 2, is_demo: false },
    campaign: { id: 'k1', title_ar: 'T', title_en: null, status: 'active', platforms: ['x', 'tiktok'] },
    account: { id: 'a1', platform: 'x', handle: 'a', profile_url: 'https://x.com/a' },
    instructions,
    resubmit_note: null,
    rounds: [round],
  };
  const clipper = { ...common, audience: 'clipper', fix_window_hours: 72, can_resubmit: true };
  const agency = {
    ...common,
    audience: 'agency',
    campaign: { ...common.campaign, code: 'CM-1', client_can_review: true },
    account: { ...common.account, verified_at: AT },
    rounds: [{ ...round, by_name: 'Reviewer' }, { ...round, side: 'system', decision: 'reject', reason_code: 'R6', by_system: true }],
    clipper: { id: 'p1', display_name: 'N', status: 'approved' },
    link_named_account: true,
    review_started_at: null,
    review_started_by_name: null,
    review_started_by_me: false,
    opinion: 'reject',
  };

  it('has two shapes, by who asked, and one never carries what is the other\'s', () => {
    expect(clipDetailOf(clipper)).toEqual(clipper);
    expect(clipDetailOf(agency)).toEqual(agency);
    expect(clipDetailOf({ ...agency, audience: 'clipper', fix_window_hours: 72, can_resubmit: false })).not.toHaveProperty('clipper');
  });

  it('is null for whoever may not see it, and when a part it needs is missing', () => {
    for (const nothing of [null, {}, { ...clipper, audience: 'brand' }]) expect(clipDetailOf(nothing)).toBeNull();
    for (const part of ['clip', 'campaign', 'account', 'instructions', 'rounds']) {
      expect(clipDetailOf({ ...clipper, [part]: null }), part).toBeNull();
      expect(clipDetailOf({ ...agency, [part]: null }), part).toBeNull();
    }
    expect(clipDetailOf({ ...agency, clipper: null })).toBeNull();
    expect(clipDetailOf({ ...clipper, can_resubmit: 'yes' })).toBeNull();
  });

  it('leaves out a round or a platform it does not know, and keeps the rest', () => {
    const detail = clipDetailOf({ ...clipper, rounds: [{ ...round, decision: 'nonsense' }, round], campaign: { ...clipper.campaign, platforms: ['x', 'facebook'] } });
    expect(detail?.rounds).toEqual([round]);
    expect(detail?.campaign.platforms).toEqual(['x']);
  });
});
