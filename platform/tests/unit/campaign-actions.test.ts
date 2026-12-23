// What each campaign action does with a form: which command it runs, with which arguments,
// and what it answers. The database is a stand-in that notes the call; the stack tests and
// the journeys run the same commands for real.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FormState } from '@/lib/errors';

interface Answer { data: unknown; error: { message: string; details?: string } | null }
const fake = vi.hoisted(() => ({
  calls: [] as unknown[][],
  answer: { data: null, error: null } as Answer,
  campaign: null as { status: string; pricing_model: string | null } | null,
  user: 'the-person' as string | null,
  revalidated: 0,
  allowed: true,
  discarded: [] as unknown[][],
  uploads: { prepareUpload: vi.fn(), attachUpload: vi.fn() },
}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    rpc: async (name: string, args: unknown) => (fake.calls.push([name, args]), fake.answer),
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: fake.campaign, error: null }) }) }) }),
    auth: { getClaims: async () => ({ data: fake.user ? { claims: { sub: fake.user } } : null }) },
  }),
}));
vi.mock('@/lib/supabase/system', () => ({
  countAttempt: async (...args: unknown[]) => (fake.calls.push(['countAttempt', ...args]), fake.allowed ? { allowed: true } : { allowed: false, retryAfterSeconds: 90 }),
  discardUpload: async (...args: unknown[]) => (fake.discarded.push(args), true),
}));
vi.mock('@/lib/campaigns/uploads', () => fake.uploads);
vi.mock('next/cache', () => ({ revalidatePath: () => (fake.revalidated += 1) }));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'ar' }));
class Redirected extends Error {
  constructor(readonly to: unknown) {
    super('redirected');
  }
}
vi.mock('@/lib/i18n/navigation', () => ({
  redirect: (to: unknown) => {
    throw new Redirected(to);
  },
}));

const actions = await import('@/lib/campaigns/actions');
const content = await import('@/lib/campaigns/content-actions');
const people = await import('@/lib/campaigns/people-actions');

const ID = '3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const OTHER = '9f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const PATH = `${ID}/7c9e6679-7425-40de-944b-e07fc1f90ae7`;

type Fields = Record<string, string | string[]>;
function form(fields: Fields): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) for (const item of [value].flat()) data.append(name, item);
  return data;
}

beforeEach(() => {
  fake.calls.length = 0;
  fake.discarded.length = 0;
  fake.revalidated = 0;
  fake.answer = { data: null, error: null };
  fake.campaign = null;
  fake.user = 'the-person';
  fake.allowed = true;
  fake.uploads.prepareUpload.mockReset().mockResolvedValue({ ok: true, data: { path: PATH, uploadUrl: 'https://storage.test/x' } });
  fake.uploads.attachUpload.mockReset().mockResolvedValue({ ok: true, data: { assetId: ID } });
});

const draft: Fields = { title_ar: 'Title', title_en: '', objective: 'Reach', audience_note: '', category: '', platforms: ['x', 'tiktok'], requested_budget: '5000' };
const draftArgs = {
  p_title_ar: 'Title',
  p_title_en: null,
  p_objective: 'Reach',
  p_audience_note: null,
  p_category: null,
  p_platforms: ['tiktok', 'x'],
  p_requested_budget: 500_000,
};
const one = { campaign_id: ID };
const reason = { campaign_id: ID, reason: ' The dates changed ' };
type FormAction = (previous: null, form: FormData) => Promise<FormState>;

const simple: [string, FormAction, Fields, string, Record<string, unknown>][] = [
  ['updateDraft', actions.updateDraftAction, { ...draft, ...one }, 'cmd_campaign_update_draft', { p_campaign: ID, ...draftArgs }],
  ['submit', actions.submitCampaignAction, one, 'cmd_campaign_submit', { p_campaign: ID }],
  ['return', actions.returnCampaignAction, reason, 'cmd_campaign_return', { p_campaign: ID, p_note: 'The dates changed' }],
  ['approve', actions.approveCampaignAction, one, 'cmd_campaign_approve', { p_campaign: ID }],
  ['activate', actions.activateCampaignAction, one, 'cmd_campaign_activate', { p_campaign: ID }],
  ['pause', actions.pauseCampaignAction, reason, 'cmd_campaign_pause', { p_campaign: ID, p_reason: 'The dates changed' }],
  ['resume', actions.resumeCampaignAction, one, 'cmd_campaign_resume', { p_campaign: ID }],
  ['requestPause', actions.requestPauseAction, reason, 'cmd_campaign_request_pause', { p_campaign: ID, p_reason: 'The dates changed' }],
  ['dismissPauseRequest', actions.dismissPauseRequestAction, one, 'cmd_campaign_dismiss_pause_request', { p_campaign: ID }],
  ['complete', actions.completeCampaignAction, one, 'cmd_campaign_complete', { p_campaign: ID }],
  ['cancel', actions.cancelCampaignAction, reason, 'cmd_campaign_cancel', { p_campaign: ID, p_reason: 'The dates changed' }],
  ['confirmFunding', actions.confirmFundingAction, one, 'cmd_funding_confirm', { p_campaign: ID }],
  ['join', actions.joinCampaignAction, { ...one, terms_version: '2', accept_terms: 'on' }, 'cmd_campaign_join', { p_campaign: ID, p_terms_version: 2 }],
  ['leave', actions.leaveCampaignAction, one, 'cmd_campaign_leave', { p_campaign: ID }],
  ['removeParticipant', actions.removeParticipantAction, { ...reason, clipper_id: OTHER }, 'cmd_campaign_remove_participant', { p_campaign: ID, p_clipper: OTHER, p_reason: 'The dates changed' }],
  ['addLink', content.addLinkAction, { ...one, asset_url: 'https://example.com/a', asset_kind: 'raw', asset_title: '' }, 'cmd_campaign_add_link', { p_campaign: ID, p_url: 'https://example.com/a', p_kind: 'raw', p_title: null }],
  ['removeAsset', content.removeAssetAction, { asset_id: ID }, 'cmd_campaign_remove_asset', { p_asset: ID }],
  ['show asset', content.setAssetVisibilityAction, { asset_id: ID, visible: '1' }, 'cmd_campaign_set_asset_visibility', { p_asset: ID, p_visible: true }],
  ['hide asset', content.setAssetVisibilityAction, { asset_id: ID, visible: '0' }, 'cmd_campaign_set_asset_visibility', { p_asset: ID, p_visible: false }],
  ['updateClient', people.updateClientAction, { org_id: ID, name_ar: 'Name', billing_email: '' }, 'cmd_client_update', { p_org_id: ID, p_name_ar: 'Name', p_name_en: null, p_commercial_reg: null, p_vat_number: null, p_billing_email: null }],
  ['suspend client', people.setClientStatusAction, { org_id: ID, status: 'suspended', reason: 'Unpaid' }, 'cmd_client_set_status', { p_org_id: ID, p_status: 'suspended', p_reason: 'Unpaid' }],
  ['reactivate client', people.setClientStatusAction, { org_id: ID, status: 'active' }, 'cmd_client_set_status', { p_org_id: ID, p_status: 'active', p_reason: null }],
  ['decideApplication', people.decideApplicationAction, { application_id: ID, decision: 'rejected', reason: 'No accounts' }, 'cmd_clipper_decide_application', { p_application: ID, p_decision: 'rejected', p_note: 'No accounts' }],
  ['suspendClipper', people.suspendClipperAction, { clipper_id: ID, reason: 'Reposts' }, 'cmd_clipper_suspend', { p_clipper: ID, p_reason: 'Reposts' }],
  ['reinstateClipper', people.reinstateClipperAction, { clipper_id: ID }, 'cmd_clipper_reinstate', { p_clipper: ID }],
];

describe('actions that run one command', () => {
  it.each(simple)('%s', async (_name, action, fields, command, args) => {
    expect(await action(null, form(fields))).toEqual({ ok: true });
    expect(fake.calls).toEqual([[command, args]]);
    expect(fake.revalidated).toBe(1);
  });

  it.each(simple)('%s: a refusal is a code and what was typed, a wrong form never reaches the database', async (_name, action, fields) => {
    fake.answer = { data: null, error: { message: 'INVALID_STATE', details: 'text from the database' } };
    const refused = await action(null, form(fields));
    expect(refused).toMatchObject({ ok: false, code: 'INVALID_STATE' });
    expect(JSON.stringify(refused)).not.toContain('text from the database');
    expect(Object.keys((refused as { values: object }).values).sort()).toEqual(Object.keys(fields).sort());
    expect(fake.revalidated).toBe(0);

    fake.calls.length = 0;
    expect(await action(null, form({}))).toMatchObject({ ok: false, code: 'VALIDATION_FAILED' });
    expect(fake.calls).toEqual([]);
  });

  it('passes on what is missing, for the refusals that list it', async () => {
    fake.answer = { data: null, error: { message: 'CAMPAIGN_INCOMPLETE', details: 'objective,raw_content' } };
    expect(await actions.submitCampaignAction(null, form(one))).toMatchObject({ code: 'CAMPAIGN_INCOMPLETE', detail: 'objective,raw_content' });
  });
});

describe('creating, and going to what was created', () => {
  const goes = async (run: Promise<unknown>) => {
    const outcome = await run.catch((error: unknown) => error);
    if (!(outcome instanceof Redirected)) throw new Error(`did not go anywhere: ${JSON.stringify(outcome)}`);
    return outcome.to;
  };

  it('a draft leads to its page in the dashboard it was started from', async () => {
    fake.answer = { data: OTHER, error: null };
    expect(await goes(actions.createDraftAction(null, form({ ...draft, org_id: ID, panel: 'admin', locale: 'en' })))).toEqual({ href: `/admin/campaigns/${OTHER}?done=created`, locale: 'en' });
    expect(fake.calls).toEqual([['cmd_campaign_create_draft', { p_org_id: ID, ...draftArgs }]]);
  });

  it('takes neither the dashboard nor the language from free text', async () => {
    fake.answer = { data: OTHER, error: null };
    for (const panel of ['', 'clipper', '//example.com', 'brand/..']) {
      expect(await actions.createDraftAction(null, form({ ...draft, org_id: ID, panel })), panel).toMatchObject({ code: 'VALIDATION_FAILED', fields: { panel: expect.any(String) } });
    }
    expect(await goes(actions.createDraftAction(null, form({ ...draft, org_id: ID, panel: 'brand', locale: '//example.com' })))).toEqual({ href: `/brand/campaigns/${OTHER}?done=created`, locale: 'ar' });
  });

  it('a client leads to its page', async () => {
    fake.answer = { data: OTHER, error: null };
    expect(await goes(people.createClientAction(null, form({ name_ar: 'Name', name_en: 'Name', locale: 'ar' })))).toEqual({ href: `/admin/clients/${OTHER}?done=created`, locale: 'ar' });
    expect(fake.calls).toEqual([['cmd_client_create', { p_name_ar: 'Name', p_name_en: 'Name', p_commercial_reg: null, p_vat_number: null, p_billing_email: null }]]);
  });

  it('a refusal stays on the form', async () => {
    fake.answer = { data: null, error: { message: 'FORBIDDEN' } };
    expect(await actions.createDraftAction(null, form({ ...draft, org_id: ID, panel: 'brand' }))).toMatchObject({ ok: false, code: 'FORBIDDEN', values: { platforms: 'x,tiktok' } });
  });
});

describe('publishing instructions', () => {
  const text = { ...one, body_ar: 'Long enough text', body_en: '', hashtags: '#one two', disclosure: 'on' };
  const sent = { p_campaign: ID, p_body_ar: 'Long enough text', p_body_en: null, p_requirements: { hashtags: ['one', 'two'], disclosure: true } };

  it('sends the text alone during review, whatever prices the form carries', async () => {
    fake.campaign = { status: 'in_review', pricing_model: 'cpm' };
    fake.answer = { data: 1, error: null };
    expect(await actions.publishInstructionsAction(null, form({ ...text, rate_per_1000: '9' }))).toEqual({ ok: true, data: { version: 1 } });
    expect(fake.calls).toEqual([['cmd_campaign_publish_terms', { ...sent, p_change_note: undefined, p_changes: {} }]]);
  });

  it('asks for a note afterwards, and sends only the prices of the campaign’s own pricing model', async () => {
    fake.campaign = { status: 'active', pricing_model: 'cpm' };
    fake.answer = { data: 3, error: null };
    const next = { ...text, min_views: '500', clip_cap: '', clipper_cap: '20', rate_per_1000: '6', fixed_reward: '7' };
    expect(await actions.publishInstructionsAction(null, form(next))).toMatchObject({ code: 'VALIDATION_FAILED', fields: { change_note: expect.any(String) } });
    expect(fake.calls).toEqual([]);
    expect(await actions.publishInstructionsAction(null, form({ ...next, change_note: 'A higher rate' }))).toEqual({ ok: true, data: { version: 3 } });
    expect(fake.calls).toEqual([
      ['cmd_campaign_publish_terms', { ...sent, p_change_note: 'A higher rate', p_changes: { rate_per_1000: 600, min_views: 500, clip_cap: null, clipper_cap: 2000 } }],
    ]);
  });

  it('is refused for a campaign that cannot be read, and for a draft', async () => {
    expect(await actions.publishInstructionsAction(null, form(text))).toMatchObject({ code: 'NOT_FOUND' });
    fake.campaign = { status: 'draft', pricing_model: 'cpm' };
    expect(await actions.publishInstructionsAction(null, form(text))).toMatchObject({ code: 'INVALID_STATE' });
    expect(fake.calls).toEqual([]);
  });
});

describe('money', () => {
  it('records a payment as simulated, whatever the form says', async () => {
    expect(await actions.recordFundingAction(null, form({ ...one, amount: '1200.50', idempotency_key: 'abcdefgh-1', method: 'bank_transfer', provider_ref: 'X' }))).toEqual({ ok: true });
    expect(fake.calls).toEqual([['cmd_funding_record', { p_campaign: ID, p_amount: 120_050, p_method: 'simulated', p_provider_ref: null, p_idempotency_key: 'abcdefgh-1' }]]);
  });

  it('answers the fee the terms come to, and what a settlement returned', async () => {
    fake.answer = { data: { returned_to_client: 700, txn_id: OTHER }, error: null };
    expect(await actions.settleCampaignAction(null, form(one))).toEqual({ ok: true, data: { returned_to_client: 700 } });
    fake.answer = { data: { fee_amount: 2000 }, error: null };
    const terms = {
      ...one, pricing_model: 'cpm', rate_per_1000: '5', rewards_budget: '100', fee_type: 'percent', fee_percent: '20', min_views: '0', starts_on: '2126-01-01', ends_on: '2126-01-31',
      review_reserve_pct: '10', close_submissions_pct: '90', earning_window_days: '30', hold_days: '3',
    };
    expect(await actions.setTermsAction(null, form(terms))).toEqual({ ok: true, data: { fee_amount: 2000 } });
    expect(fake.calls[1]).toEqual(['cmd_campaign_set_terms', { p_campaign: ID, p_terms: expect.objectContaining({ rate_per_1000: 500, starts_at: '2126-01-01T00:00:00+03:00', audience_rule: '' }) }]);
  });
});

describe('uploads', () => {
  const file = { campaignId: ID, mime: 'image/png', size: 70, kind: 'raw', title: ' Logo ' };

  it('counts each prepared file against the person, then prepares it', async () => {
    expect(await content.prepareUploadAction(file)).toMatchObject({ ok: true, data: { path: PATH } });
    expect(fake.calls).toEqual([['countAttempt', 'file_upload', 'the-person']]);
    expect(fake.uploads.prepareUpload).toHaveBeenCalledWith(expect.anything(), { ...file, title: 'Logo' });
  });

  it('prepares nothing for a wrong input, a missing session or a person over the limit', async () => {
    expect(await content.prepareUploadAction({ ...file, mime: 'text/html' })).toMatchObject({ code: 'VALIDATION_FAILED', fields: { mime: expect.any(String) } });
    expect(await content.prepareUploadAction(null as never)).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(fake.calls).toEqual([]);
    fake.user = null;
    expect(await content.prepareUploadAction(file)).toEqual({ ok: false, code: 'UNAUTHENTICATED' });
    expect(fake.calls).toEqual([]);
    fake.user = 'the-person';
    fake.allowed = false;
    expect(await content.prepareUploadAction(file)).toEqual({ ok: false, code: 'RATE_LIMITED', retryAfterSeconds: 90 });
    expect(fake.uploads.prepareUpload).not.toHaveBeenCalled();
  });

  it('attaches only a path of the campaign named, and shows it only when it worked', async () => {
    const stored = { campaignId: ID, path: PATH, kind: 'raw', title: '' };
    expect(await content.attachUploadAction({ ...stored, path: `${OTHER}/${OTHER}` })).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(fake.uploads.attachUpload).not.toHaveBeenCalled();
    expect(await content.attachUploadAction(stored)).toEqual({ ok: true, data: { assetId: ID } });
    expect(fake.revalidated).toBe(1);
    fake.uploads.attachUpload.mockResolvedValue({ ok: false, code: 'FILE_TYPE_NOT_ALLOWED' });
    expect(await content.attachUploadAction(stored)).toEqual({ ok: false, code: 'FILE_TYPE_NOT_ALLOWED' });
    expect(fake.revalidated).toBe(1);
  });

  it('deletes a removed item’s file where the database says it was, never where the form says', async () => {
    const named = { asset_id: ID, bucket: 'campaign-assets', path: `${OTHER}/${OTHER}` };
    expect(await content.removeAssetAction(null, form(named))).toEqual({ ok: true }); // a link: no file
    expect(fake.discarded).toEqual([]);
    fake.answer = { data: { bucket: 'campaign-assets', path: PATH }, error: null };
    expect(await content.removeAssetAction(null, form(named))).toEqual({ ok: true });
    expect(fake.discarded).toEqual([['campaign-assets', PATH]]);
    fake.answer = { data: null, error: { message: 'NOT_FOUND' } };
    expect(await content.removeAssetAction(null, form(named))).toMatchObject({ code: 'NOT_FOUND' });
    expect(fake.discarded).toHaveLength(1);
  });
});
