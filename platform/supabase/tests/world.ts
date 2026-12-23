// A small, complete world used by the permission tests: one agency with every staff role,
// two brands, three clippers, and one row (at least) in every table, owned by a known party.
//
// Every row gets a label in the table `test_world.labels`, so a test can ask
// "which rows does this person see?" and get back names like A, B, clipperX — not ids.
import { randomUUID } from 'node:crypto';
import type { Db } from './helpers';
import { one } from './helpers';

export const personas = [
  'anon',
  'outsider', // signed in, email confirmed, but never completed sign-up: no profile
  'owner',
  'owner_aal1', // the same owner, in a session without the second step
  'manager',
  'reviewer',
  'finance',
  'community',
  'ownerA',
  'memberA', // brand A member with no extra permission
  'billingA', // brand A member with view_billing
  'teamA', // brand A member with manage_team
  'suspendedA', // brand A member whose account is suspended
  'ownerB',
  'clipperX', // approved, joined campaign A
  'clipperY', // approved, joined campaign B
  'applicantZ', // applied, not approved yet
] as const;
export type Persona = (typeof personas)[number];

export const AGENCY = ['owner', 'manager', 'reviewer', 'finance', 'community'] as const;
export const BRAND_A = ['ownerA', 'memberA', 'billingA', 'teamA'] as const;
export const CLIPPERS = ['clipperX', 'clipperY', 'applicantZ'] as const;

export interface World {
  users: Record<Exclude<Persona, 'anon' | 'owner_aal1'>, string>;
  orgs: { agency: string; A: string; B: string };
  campaigns: { A: string; B: string; draftA: string };
  clips: { X: string; Y: string };
  memberships: Record<string, string>;
}

export interface SessionOptions {
  aal?: 'aal1' | 'aal2';
  /** Seconds since the person last proved who they are. */
  authAgeSeconds?: number;
  sessionId?: string;
}

/** Makes the following statements run as this signed-in user, the way the Data API would. */
export async function actAs(db: Db, userId: string, options: SessionOptions = {}): Promise<void> {
  const claims = {
    sub: userId,
    role: 'authenticated',
    aal: options.aal ?? 'aal1',
    session_id: options.sessionId ?? randomUUID(),
    amr: [{ method: 'password', timestamp: Math.floor(Date.now() / 1000) - (options.authAgeSeconds ?? 0) }],
  };
  await db.query('reset role');
  await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
  await db.query('set local role authenticated');
}

export async function actAsAnon(db: Db): Promise<void> {
  await db.query('reset role');
  await db.query(`select set_config('request.jwt.claims', '', true)`);
  await db.query('set local role anon');
}

/** Back to the database owner, for building fixtures and inspecting results. */
export async function actAsSystem(db: Db): Promise<void> {
  await db.query('reset role');
  await db.query(`select set_config('request.jwt.claims', '', true)`);
}

export async function actAsPersona(db: Db, world: World, persona: Persona): Promise<void> {
  if (persona === 'anon') return actAsAnon(db);
  if (persona === 'owner_aal1') return actAs(db, world.users.owner, { aal: 'aal1' });
  const staff = (AGENCY as readonly string[]).includes(persona);
  return actAs(db, world.users[persona], { aal: staff ? 'aal2' : 'aal1' });
}

async function user(
  db: Db,
  label: string,
  options: { profile?: boolean; confirmed?: boolean; existingId?: string } = {},
): Promise<string> {
  const id = options.existingId ?? randomUUID();
  if (!options.existingId) {
    await db.query(
      `insert into auth.users (id, email, email_confirmed_at) values ($1, $2, $3)`,
      [id, `${label.toLowerCase()}-${id.slice(0, 8)}@example.test`, options.confirmed === false ? null : new Date()],
    );
  }
  if (options.profile !== false) {
    await db.query('insert into public.profiles (id, full_name) values ($1, $2)', [id, label]);
  }
  return id;
}

async function id(db: Db, sql: string, params: unknown[] = []): Promise<string> {
  return (await one<{ id: string }>(db, sql, params)).id;
}

/**
 * Builds the world. `existingUsers` maps personas to accounts that already exist in
 * auth.users — used on the real stack, where accounts are created by the auth service.
 */
export async function buildWorld(db: Db, existingUsers: Partial<World['users']> = {}): Promise<World> {
  await actAsSystem(db);
  const labels: Array<[string, string]> = [];
  const label = (rowId: string, name: string) => {
    labels.push([rowId, name]);
    return rowId;
  };

  // ── People ──────────────────────────────────────────────────────────────
  const users = {} as World['users'];
  for (const p of personas) {
    if (p === 'anon' || p === 'owner_aal1') continue;
    users[p] = label(await user(db, p, { profile: p !== 'outsider', existingId: existingUsers[p] }), p);
  }

  const agency = label(await id(db, `select id from public.organizations where type = 'agency'`), 'agency');
  const orgA = label(await id(db, `insert into public.organizations (type, name_ar) values ('brand', 'العلامة أ') returning id`), 'A');
  const orgB = label(await id(db, `insert into public.organizations (type, name_ar) values ('brand', 'العلامة ب') returning id`), 'B');

  const memberships: Record<string, string> = {};
  const member = async (who: keyof World['users'], org: string, roles: string, permissions = '{}') => {
    memberships[who] = await id(
      db,
      `insert into public.memberships (user_id, org_id, roles, permissions)
       values ($1, $2, $3::public.member_role[], $4::jsonb) returning id`,
      [users[who], org, roles, permissions],
    );
  };
  await member('owner', agency, '{agency_owner}');
  await member('manager', agency, '{campaign_manager}');
  await member('reviewer', agency, '{reviewer}');
  await member('finance', agency, '{finance}');
  await member('community', agency, '{community}');
  await member('ownerA', orgA, '{brand_owner}');
  await member('memberA', orgA, '{brand_member}');
  await member('billingA', orgA, '{brand_member}', '{"view_billing": true}');
  await member('teamA', orgA, '{brand_member}', '{"manage_team": true}');
  await member('suspendedA', orgA, '{brand_member}', '{"view_billing": true, "manage_team": true}');
  await member('ownerB', orgB, '{brand_owner}');
  await db.query(`update public.profiles set status = 'suspended' where id = $1`, [users.suspendedA]);

  for (const [who, status] of [['clipperX', 'approved'], ['clipperY', 'approved'], ['applicantZ', 'applied']] as const) {
    await db.query(`insert into public.clipper_profiles (user_id, display_name, status) values ($1, $2, $3)`, [users[who], who, status]);
  }
  await db.query(`insert into public.clipper_applications (user_id, sample_links) values ($1, '{https://example.test/sample}')`, [users.applicantZ]);

  const invite = (org: string, email: string, roles: string) =>
    db.query(
      `insert into public.invitations (org_id, email, roles, token_hash, expires_at, invited_by)
       values ($1, $2, $3::public.member_role[], $4, now() + interval '7 days', $5)`,
      [org, email, roles, randomUUID(), users.owner],
    );
  await invite(agency, 'new-reviewer@example.test', '{reviewer}');
  await invite(orgA, 'new-a@example.test', '{brand_member}');
  await invite(orgB, 'new-b@example.test', '{brand_member}');

  // ── Campaigns ───────────────────────────────────────────────────────────
  const campaign = async (org: string, name: string, status: string) =>
    label(
      await id(
        db,
        `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000,
                                       rewards_budget, fee_amount, requested_budget, starts_at, ends_at, current_terms_version)
         values ($1, $2, '{tiktok}', $3::public.campaign_status, 'cpm', 500, 2000000, 300000, 2500000,
                 now() - interval '1 day', now() + interval '20 days', 1) returning id`,
        [org, `حملة ${name}`, status],
      ),
      name,
    );
  const campA = await campaign(orgA, 'A', 'active');
  const campB = await campaign(orgB, 'B', 'paused');
  const draftA = label(
    await id(db, `insert into public.campaigns (org_id, title_ar, platforms) values ($1, 'مسودة', '{tiktok}') returning id`, [orgA]),
    'draftA',
  );

  const file = async (name: string, owner: string, org: string | null, camp: string | null, purpose = 'test') =>
    label(
      await id(
        db,
        `insert into public.files (bucket, path, owner_user_id, org_id, campaign_id, mime, size_bytes, purpose)
         values ('private', $1, $2, $3, $4, 'video/mp4', 1000, $5) returning id`,
        [`${name}/${randomUUID()}`, owner, org, camp, purpose],
      ),
      name,
    );
  const clipIds: Record<string, string> = {};
  for (const [name, camp, org, owner, clipper] of [
    ['A', campA, orgA, users.ownerA, users.clipperX],
    ['B', campB, orgB, users.ownerB, users.clipperY],
  ] as const) {
    await db.query(
      `insert into public.campaign_terms_versions (campaign_id, version, body_ar, terms, published_by)
       values ($1, 1, 'التعليمات', '{"fee_amount": 300000}', $2)`,
      [camp, users.manager],
    );
    const open = await file(`f${name}`, owner, org, camp);
    const hidden = await file(`f${name}2`, owner, org, camp);
    await db.query(
      `insert into public.campaign_assets (campaign_id, file_id, kind, visible_to_clippers)
       values ($1, $2, 'raw', true), ($1, $3, 'brief', false)`,
      [camp, open, hidden],
    );
    await db.query(`insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version) values ($1, $2, 1)`, [camp, clipper]);
    await db.query(`insert into public.campaign_state_events (campaign_id, from_status, to_status, actor_id) values ($1, 'approved', 'active', $2)`, [camp, users.manager]);

    const who = name === 'A' ? 'X' : 'Y';
    const social = await id(db, `insert into public.social_accounts (clipper_id, platform, handle) values ($1, 'tiktok', $2) returning id`, [clipper, `handle_${who}`]);
    const clip = label(
      await id(
        db,
        `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version)
         values ($1, $2, $3, 'tiktok', $4, $5, 1) returning id`,
        [camp, clipper, social, `https://www.tiktok.com/@h/video/${who}`, `video-${who}-${randomUUID()}`],
      ),
      who,
    );
    clipIds[who] = clip;
    await db.query(`insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision) values ($1, $2, 'agency', 'approve')`, [clip, users.reviewer]);
    // The client's opinion on clip X, so that the matrix shows who reads a row of either side.
    if (who === 'X') await db.query(`insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision) values ($1, $2, 'brand', 'approve')`, [clip, owner]);
    const evidence = await file('ev', users.reviewer, null, null);
    await db.query(
      `insert into public.view_snapshots (clip_id, views, source, captured_at, recorded_by, evidence_file_id, status, approved_by, approved_at, counted)
       values ($1, 16000, 'manual', now(), $2, $3, 'approved', $2, now(), true)`,
      [clip, users.reviewer, evidence],
    );
    // One more, still waiting: the agency's alone.
    await db.query(
      `insert into public.view_snapshots (clip_id, views, source, captured_at, recorded_by, evidence_file_id)
       values ($1, 17000, 'api', now(), null, null)`,
      [clip],
    );
    const flag = await id(db, `insert into public.fraud_flags (clip_id, clipper_id, signal) values ($1, $2, 'test_signal') returning id`, [clip, clipper]);
    const accrual = await id(
      db,
      `select internal.ledger_transfer('reward_accrued', $1, internal.ledger_account('external'), internal.ledger_account('adjustments'), 100, true, null, $2, $3) as id`,
      [`world-${randomUUID()}`, camp, clip],
    );
    await db.query(
      `insert into public.reward_holds (clip_id, campaign_id, clipper_id, accrual_txn_id, amount, release_at, is_simulated)
       values ($1, $2, $3, $4, 100, now() + interval '3 days', true)`,
      [clip, camp, clipper, accrual],
    );
    await db.query(
      `insert into public.reward_reversals (clip_id, campaign_id, clipper_id, flag_id, idempotency_key, reason_code, note, from_pending, from_available, shortfall, reversed_by, is_simulated)
       values ($1, $2, $3, $4, $5, 'X1', 'سبب', 0, 0, 0, $6, true)`,
      [clip, camp, clipper, flag, `world-${randomUUID()}`, users.manager],
    );
    await db.query(`insert into public.reward_accruals (clip_id) values ($1) on conflict do nothing`, [clip]);
    await db.query(`insert into public.funding_records (campaign_id, amount) values ($1, 2300000)`, [camp]);
    await db.query(`insert into public.campaign_stats (campaign_id) values ($1) on conflict do nothing`, [camp]);
    await db.query(`insert into public.clipper_stats (clipper_id) values ($1) on conflict do nothing`, [clipper]);
    const method = await id(db, `insert into public.payout_methods (clipper_id, holder_name) values ($1, $2) returning id`, [clipper, who]);
    await db.query(`insert into public.withdrawals (clipper_id, amount, payout_method_id) values ($1, 5000, $2)`, [clipper, method]);

    const number = `T-${name}-${randomUUID().slice(0, 8)}`;
    const issued = await id(
      db,
      `insert into public.invoices (org_id, campaign_id, number, kind, subtotal, vat, total, status, issued_at)
       values ($1, $2, $3, 'fee', 300000, 45000, 345000, 'issued', now()) returning id`,
      [org, camp, number],
    );
    await db.query(`insert into public.invoice_lines (invoice_id, description_ar, amount) values ($1, 'رسوم', 300000)`, [issued]);
  }
  // A campaign file of client A whose uploader is not on the client's team (any more): it is
  // the client's and the agency's to read, and having uploaded it gives its uploader nothing.
  await file('fLeft', users.applicantZ, orgA, campA, 'campaign_asset');
  const draftInvoice = await id(
    db,
    `insert into public.invoices (org_id, number, kind, subtotal, vat, total) values ($1, $2, 'fee', 100, 0, 100) returning id`,
    [orgA, `T-draft-${randomUUID().slice(0, 8)}`],
  );
  await db.query(`insert into public.invoice_lines (invoice_id, description_ar, amount) values ($1, 'مسودة', 100)`, [draftInvoice]);

  await db.query(`insert into public.appeals (clip_id, clipper_id, body) values ($1, $2, 'أعترض على القرار')`, [clipIds.X, users.clipperX]);
  await db.query(`insert into public.referrals (referrer_clipper_id, referred_clipper_id) values ($1, $2)`, [users.clipperX, users.clipperY]);

  // ── Money ───────────────────────────────────────────────────────────────
  await db.query(
    `select internal.ledger_transfer('funding_recorded', $1, internal.ledger_account('external'),
                                     internal.ledger_account('client_funding', $2), 2300000, true)`,
    [`world-${randomUUID()}`, orgA],
  );

  await db.query(`insert into public.refunds (org_id, kind, amount, reason, prepared_by, idempotency_key, is_simulated) values ($1, 'refund', 100, 'سبب', $2, $3, true)`, [
    orgA, users.finance, `world-${randomUUID()}`,
  ]);
  await db.query(`insert into public.reconciliation_runs (run_by) values ($1)`, [users.finance]);

  // ── Operations ──────────────────────────────────────────────────────────
  for (const who of ['clipperX', 'ownerA'] as const) {
    await db.query(`insert into public.notifications (user_id, kind, title_ar) values ($1, 'test', 'تنبيه')`, [users[who]]);
    const ticket = await id(
      db,
      `insert into public.support_tickets (opened_by, category, subject, assigned_to) values ($1, 'general', 'سؤال', $2) returning id`,
      [users[who], who === 'clipperX' ? users.reviewer : null],
    );
    await db.query(
      `insert into public.ticket_messages (ticket_id, author_id, body, internal) values ($1, $2, 'مرحبا', false), ($1, $3, 'ملاحظة داخلية', true)`,
      [ticket, users[who], users.community],
    );
  }
  await db.query(`insert into public.platform_reads (clip_id) select id from public.clips limit 1`);
  // The clipper's proof of audience: theirs, and still only the agency's to open.
  const audience = await id(db, `insert into public.files (bucket, path, mime, size_bytes, purpose) values ('view-proofs', 'world/audience', 'video/mp4', 1, 'audience_proof') returning id`);
  label(audience, 'fAudience');
  await db.query(`insert into public.audience_proofs (clip_id, file_id) values ($1, $2)`, [clipIds.X, audience]);
  await db.query(`insert into public.erasure_requests (user_id) values ($1)`, [users.clipperX]);
  await db.query(`insert into public.email_deliveries (notification_id) select id from public.notifications where user_id = $1`, [users.ownerA]);
  await db.query(`insert into public.notification_templates (key, subject_ar, body_ar) values ('test.template', 'عنوان', 'نص')`);
  await db.query(
    `insert into public.learning_articles (slug, title_ar, body_ar, audience, published) values
       ('clipper-pub', 'للكليبر', 'نص', 'clipper', true),
       ('clipper-draft', 'مسودة', 'نص', 'clipper', false),
       ('brand-pub', 'للمعلن', 'نص', 'brand', true)`,
  );
  for (const [kind, name] of [['campaign', 'inquiryCampaign'], ['contact', 'inquiryContact']] as const) {
    label(
      await id(
        db,
        `insert into public.inquiries (kind, full_name, email, details)
         values ($1::public.inquiry_kind, 'زائر', $2, '{"goal":"x","message":"x"}') returning id`,
        [kind, `${name}@example.test`],
      ),
      name,
    );
  }
  await db.query(`select internal.audit_write('test.event', 'world')`);
  await db.query(`insert into public.jobs (kind) values ('test')`);
  await db.query(`insert into public.session_activity (session_id, user_id) values ($1, $2)`, [randomUUID(), users.owner]);
  await db.query(`insert into public.rate_limit_events (bucket, subject_hash) values ('sign_in', 'x')`);

  // Lives only inside the test transaction, which is always rolled back.
  await db.query('create schema test_world');
  await db.query('create table test_world.labels (id uuid primary key, label text not null)');
  await db.query(
    `insert into test_world.labels select * from unnest($1::uuid[], $2::text[]) on conflict (id) do nothing`,
    [labels.map((l) => l[0]), labels.map((l) => l[1])],
  );
  await db.query('grant usage on schema test_world to anon, authenticated');
  await db.query('grant select on test_world.labels to anon, authenticated');

  return {
    users,
    orgs: { agency, A: orgA, B: orgB },
    campaigns: { A: campA, B: campB, draftA },
    clips: { X: clipIds.X!, Y: clipIds.Y! },
    memberships,
  };
}
