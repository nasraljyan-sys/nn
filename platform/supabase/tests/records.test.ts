// Append-only records and the business rules the schema itself enforces.
import { afterAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { closePool, createBrand, createCampaign, createClipper, createUser, one, rolledBack } from './helpers';

afterAll(closePool);

async function expectRejected(db: PoolClient, sql: string, params: unknown[], pattern: RegExp) {
  await db.query('savepoint expect_rejected');
  await expect(db.query(sql, params), sql).rejects.toThrow(pattern);
  await db.query('rollback to expect_rejected');
}

/** A campaign with published terms, a clipper with a social account, and one submitted clip. */
async function clipFixture(db: PoolClient) {
  const org = await createBrand(db);
  const campaign = await createCampaign(db, org);
  const reviewer = await createUser(db, 'Reviewer');
  const clipper = await createClipper(db);
  await db.query(
    `insert into public.campaign_terms_versions (campaign_id, version, body_ar, published_by) values ($1, 1, 'التعليمات', $2)`,
    [campaign, reviewer],
  );
  const social = await one<{ id: string }>(
    db,
    `insert into public.social_accounts (clipper_id, platform, handle) values ($1, 'tiktok', $2) returning id`,
    [clipper, `handle_${randomUUID().slice(0, 8)}`],
  );
  const videoId = randomUUID();
  const clip = await one<{ id: string }>(
    db,
    `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version)
     values ($1, $2, $3, 'tiktok', $4, $5, 1) returning id`,
    [campaign, clipper, social.id, `https://www.tiktok.com/@x/video/${videoId}`, videoId],
  );
  return { org, campaign, reviewer, clipper, social: social.id, clip: clip.id, videoId };
}

describe('one agency (D1)', () => {
  it('exists after migration and cannot be duplicated', async () => {
    await rolledBack(async (db) => {
      const row = await one<{ n: number }>(db, `select count(*)::int as n from public.organizations where type = 'agency'`);
      expect(row.n).toBe(1);
      await expect(
        db.query(`insert into public.organizations (type, name_ar) values ('agency', 'وكالة ثانية')`),
      ).rejects.toThrow(/organizations_single_agency/);
    });
  });
});

describe('memberships', () => {
  it('keeps agency roles inside the agency and brand roles inside brands', async () => {
    await rolledBack(async (db) => {
      const user = await createUser(db);
      const brand = await createBrand(db);
      const agency = (await one<{ id: string }>(db, `select id from public.organizations where type = 'agency'`)).id;
      const insert = `insert into public.memberships (user_id, org_id, roles) values ($1, $2, $3::public.member_role[])`;

      await expectRejected(db, insert, [user, brand, '{finance}'], /ROLE_ORG_MISMATCH/);
      await expectRejected(db, insert, [user, agency, '{brand_owner}'], /ROLE_ORG_MISMATCH/);
      await expectRejected(db, insert, [user, agency, '{}'], /memberships_roles_check/);

      // BR-1.1: one person may hold several agency roles.
      await db.query(insert, [user, agency, '{reviewer,community}']);
      await db.query(insert, [user, brand, '{brand_owner}']);
    });
  });
});

describe('campaigns', () => {
  it('cannot leave draft without complete commercial terms (BR-2.3)', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const campaign = await createCampaign(db, org);
      await db.query(`update public.campaigns set status = 'in_review' where id = $1`, [campaign]);
      await expectRejected(
        db,
        `update public.campaigns set status = 'approved' where id = $1`,
        [campaign],
        /campaigns_terms_complete/,
      );
      await expectRejected(
        db,
        `update public.campaigns set status = 'approved', pricing_model = 'cpm', rewards_budget = 1000000,
                fee_amount = 250000, starts_at = now(), ends_at = now() + interval '21 days', current_terms_version = 1
          where id = $1`,
        [campaign],
        /campaigns_terms_complete/, // cpm pricing without a rate
      );
      await db.query(
        `update public.campaigns set status = 'approved', pricing_model = 'cpm', rate_per_1000 = 500,
                rewards_budget = 1000000, fee_amount = 250000, starts_at = now(),
                ends_at = now() + interval '21 days', current_terms_version = 1
          where id = $1`,
        [campaign],
      );
    });
  });

  it('gives each campaign a unique readable code', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const a = await one<{ code: string }>(db, 'select code from public.campaigns where id = $1', [await createCampaign(db, org)]);
      const b = await one<{ code: string }>(db, 'select code from public.campaigns where id = $1', [await createCampaign(db, org)]);
      expect(a.code).toMatch(/^CM-\d{4,}$/);
      expect(b.code).not.toBe(a.code);
    });
  });

  it('keeps published terms and the state history unchanged (BR-2.12, BR-2.14)', async () => {
    await rolledBack(async (db) => {
      const { campaign } = await clipFixture(db);
      await db.query(`insert into public.campaign_state_events (campaign_id, from_status, to_status) values ($1, 'draft', 'in_review')`, [campaign]);
      await expectRejected(db, `update public.campaign_terms_versions set body_ar = 'نص آخر' where campaign_id = $1`, [campaign], /IMMUTABLE_RECORD/);
      await expectRejected(db, `delete from public.campaign_terms_versions where campaign_id = $1`, [campaign], /IMMUTABLE_RECORD/);
      await expectRejected(db, `update public.campaign_state_events set reason = 'x' where campaign_id = $1`, [campaign], /IMMUTABLE_RECORD/);
      await expectRejected(db, `delete from public.campaign_state_events where campaign_id = $1`, [campaign], /IMMUTABLE_RECORD/);
    });
  });
});

describe('clips', () => {
  it('accepts a published video only once across the whole system (BR-3.2)', async () => {
    await rolledBack(async (db) => {
      const first = await clipFixture(db);
      const second = await clipFixture(db); // another campaign, another clipper
      await expectRejected(
        db,
        `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version)
         values ($1, $2, $3, 'tiktok', 'https://vm.tiktok.com/short', $4, 1)`,
        [second.campaign, second.clipper, second.social, first.videoId],
        /clips_platform_platform_video_id_key/,
      );
    });
  });

  it('must reference a terms version that exists for its campaign (BR-3.4)', async () => {
    await rolledBack(async (db) => {
      const { campaign, clipper, social } = await clipFixture(db);
      await expectRejected(
        db,
        `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version)
         values ($1, $2, $3, 'tiktok', 'https://x', $4, 7)`,
        [campaign, clipper, social, randomUUID()],
        /clips_campaign_id_terms_version_fkey/,
      );
    });
  });

  it('gives one social account to one clipper only', async () => {
    await rolledBack(async (db) => {
      const a = await createClipper(db);
      const b = await createClipper(db);
      await db.query(`insert into public.social_accounts (clipper_id, platform, handle) values ($1, 'tiktok', 'Rayan.Clips')`, [a]);
      await expectRejected(
        db,
        `insert into public.social_accounts (clipper_id, platform, handle) values ($1, 'tiktok', 'rayan.clips')`,
        [b],
        /social_accounts_platform_handle/,
      );
      // The same handle on another platform is a different account.
      await db.query(`insert into public.social_accounts (clipper_id, platform, handle) values ($1, 'instagram', 'rayan.clips')`, [b]);
    });
  });
});

describe('reviews (BR-3.5)', () => {
  it('refuses a rejection or change request without a reason code and a written note', async () => {
    await rolledBack(async (db) => {
      const { clip, reviewer } = await clipFixture(db);
      const insert = `insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note)
                      values ($1, $2, 'agency', $3, $4, $5)`;
      await expectRejected(db, insert, [clip, reviewer, 'reject', null, 'جودة ضعيفة'], /clip_reviews_reason_required/);
      await expectRejected(db, insert, [clip, reviewer, 'reject', 'R3', null], /clip_reviews_reason_required/);
      await expectRejected(db, insert, [clip, reviewer, 'request_changes', 'F1', '  '], /clip_reviews_reason_required/);
      await expectRejected(db, insert, [clip, reviewer, 'reject', 'NOPE', 'سبب'], /clip_reviews_reason_code_fkey/);
      await db.query(insert, [clip, reviewer, 'reject', 'R3', 'الصورة غير واضحة في معظم المقطع']);
      await db.query(insert, [clip, reviewer, 'approve', null, null]);
    });
  });

  it('keeps every decision: no edits, no deletions', async () => {
    await rolledBack(async (db) => {
      const { clip, reviewer } = await clipFixture(db);
      await db.query(
        `insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision) values ($1, $2, 'agency', 'approve')`,
        [clip, reviewer],
      );
      await expectRejected(db, `update public.clip_reviews set decision = 'reject' where clip_id = $1`, [clip], /IMMUTABLE_RECORD/);
      await expectRejected(db, `delete from public.clip_reviews where clip_id = $1`, [clip], /IMMUTABLE_RECORD/);
    });
  });
});

describe('view snapshots (BR-4.1, BR-4.2)', () => {
  it('refuses a manual reading without evidence', async () => {
    await rolledBack(async (db) => {
      const { clip, reviewer } = await clipFixture(db);
      await expectRejected(
        db,
        `insert into public.view_snapshots (clip_id, views, source, captured_at, recorded_by) values ($1, 16000, 'manual', now(), $2)`,
        [clip, reviewer],
        /view_snapshots_manual_evidence/,
      );
      await expectRejected(
        db,
        `insert into public.view_snapshots (clip_id, views, source, captured_at) values ($1, -1, 'api', now())`,
        [clip],
        /view_snapshots_views_check/,
      );
    });
  });

  it('never changes a recorded number; its status can be decided once', async () => {
    await rolledBack(async (db) => {
      const { clip, reviewer } = await clipFixture(db);
      const snapshot = await one<{ id: string }>(
        db,
        `insert into public.view_snapshots (clip_id, views, source, captured_at) values ($1, 61200, 'api', now()) returning id`,
        [clip],
      );
      await expectRejected(db, `update public.view_snapshots set views = 99999 where id = $1`, [snapshot.id], /IMMUTABLE_RECORD/);
      await expectRejected(db, `update public.view_snapshots set source = 'manual' where id = $1`, [snapshot.id], /IMMUTABLE_RECORD/);
      await expectRejected(db, `delete from public.view_snapshots where id = $1`, [snapshot.id], /IMMUTABLE_RECORD/);

      await db.query(
        `update public.view_snapshots set status = 'approved', approved_by = $2, approved_at = now() where id = $1`,
        [snapshot.id, reviewer],
      );
      await expectRejected(db, `update public.view_snapshots set status = 'rejected' where id = $1`, [snapshot.id], /IMMUTABLE_RECORD/);
    });
  });
});

describe('audit log', () => {
  it('records who did what, and can never be edited or erased', async () => {
    await rolledBack(async (db) => {
      const actor = await createUser(db, 'Owner');
      await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: actor })]);
      await db.query(`select set_config('clipmode.request_id', 'req-123', true)`);
      const id = (await one<{ id: number }>(
        db,
        `select internal.audit_write('settings.update', 'settings', null, '{"hold_days":3}', '{"hold_days":5}') as id`,
      )).id;

      const row = await one<{ actor_id: string; request_id: string; action: string }>(
        db,
        'select actor_id, request_id, action from public.audit_log where id = $1',
        [id],
      );
      expect(row).toEqual({ actor_id: actor, request_id: 'req-123', action: 'settings.update' });

      await expectRejected(db, `update public.audit_log set action = 'x' where id = $1`, [id], /IMMUTABLE_RECORD/);
      await expectRejected(db, `delete from public.audit_log where id = $1`, [id], /IMMUTABLE_RECORD/);
      await expectRejected(db, `truncate public.audit_log`, [], /IMMUTABLE_RECORD/);
    });
  });
});

describe('finance records', () => {
  it('allow one open withdrawal per clipper and require a note to reject (BR-6.18, BR-6.10)', async () => {
    await rolledBack(async (db) => {
      const clipper = await createClipper(db);
      const method = await one<{ id: string }>(
        db,
        `insert into public.payout_methods (clipper_id, holder_name) values ($1, 'كليبر اختبار') returning id`,
        [clipper],
      );
      const insert = `insert into public.withdrawals (clipper_id, amount, payout_method_id) values ($1, $2, $3) returning id`;
      const first = await one<{ id: string }>(db, insert, [clipper, 10000, method.id]);
      await expectRejected(db, insert, [clipper, 5000, method.id], /withdrawals_one_open_per_clipper/);
      await expectRejected(db, insert, [clipper, 0, method.id], /withdrawals_amount_check/);
      await expectRejected(db, `update public.withdrawals set status = 'rejected' where id = $1`, [first.id], /withdrawals_rejection_note/);
      await db.query(`update public.withdrawals set status = 'rejected', rejection_note = 'الاسم لا يطابق' where id = $1`, [first.id]);
      await db.query(insert, [clipper, 5000, method.id]); // a new request is possible once the first is closed
    });
  });

  it('keep invoice totals consistent and never mark a simulated funding as real', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const campaign = await createCampaign(db, org);
      await expectRejected(
        db,
        `insert into public.invoices (org_id, number, kind, subtotal, vat, total) values ($1, 'T-1', 'fee', 250000, 37500, 250000)`,
        [org],
        /invoices_check/,
      );
      await expectRejected(
        db,
        `insert into public.funding_records (campaign_id, amount, method, is_simulated) values ($1, 1000, 'simulated', false)`,
        [campaign],
        /funding_records_check/,
      );
    });
  });
});
