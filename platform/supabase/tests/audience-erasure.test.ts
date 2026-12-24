// The proof of a clip's audience (BR-4.7) and the erasure of an account (BR §10), migration 0031.
import { afterAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { closePool, createUser, one, reconcile, rolledBack } from './helpers';
import { acceptedClip, accept, call, clipper, proof, reading, reject, release, rewardCampaign, rowsAs, run, staff, submitClip, type Campaign, type Staff } from './reward-scene';

afterAll(closePool);

type People = Staff & { owner: string };
const within = (fn: (db: Db, people: People) => Promise<void>) =>
  rolledBack(async (db) => {
    const people = await staff(db);
    const owner = await createUser(db, 'owner');
    await db.query(`insert into public.memberships (user_id, org_id, roles) select $1, id, '{agency_owner}' from public.organizations where type = 'agency'`, [owner]);
    return fn(db, { ...people, owner });
  });
const fails = (code: string) => expect.objectContaining({ ok: false, code });

const SUBMIT = 'public.cmd_audience_proof_submit($1, $2, $3)';
const DECIDE = 'public.cmd_audience_proof_decide($1, $2, $3)';
const PREPARE = `public.cmd_view_proof_prepare($1, 'image/png', 1000)`;
const ERASE = 'public.cmd_account_erase($1)';
interface Audience {
  rule: string | null;
  can_send: boolean;
  proofs: { id: string; status: string; decision_note: string | null; decided_by_name: string | null; file: { file_id: string } | null }[];
}
const audience = (db: Db, who: string, clip: string) => run<Audience | null>(db, who, 'public.clip_audience($1)', [clip]);
const asking = async (db: Db): Promise<Campaign> => {
  const campaign = await rewardCampaign(db);
  await db.query(`update public.campaigns set audience_rule = '"٧٠٪ من المشاهدين في السعودية"' where id = $1`, [campaign.id]);
  return campaign;
};
const settle = (db: Db, campaign: Campaign) => db.query(`update public.campaigns set settled_at = now() where id = $1`, [campaign.id]);
const notices = async (db: Db, who: string, kind: string) => (await db.query('select 1 from public.notifications where user_id = $1 and kind = $2', [who, kind])).rowCount;

describe('BR-4.7 the proof of an audience', () => {
  it('is the clipper’s to send and a reviewer’s to judge, and a refused one may be sent again', () =>
    within(async (db, people) => {
      const me = await clipper(db);
      const clip = await submitClip(db, await asking(db), me);
      expect(await audience(db, me, clip)).toEqual({ rule: '٧٠٪ من المشاهدين في السعودية', can_send: true, proofs: [] });

      const first = await run<string>(db, me, SUBMIT, [clip, await proof(db, me, clip), 'آخر 28 يوماً']);
      expect(await notices(db, people.reviewer, 'audience.sent')).toBe(1);
      expect((await audience(db, me, clip))?.can_send).toBe(false);
      expect(await call(db, me, PREPARE, [clip])).toEqual(fails('NOT_FOUND')); // one at a time
      expect(await call(db, me, DECIDE, [first, true, null])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, people.finance, DECIDE, [first, true, null])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, people.reviewer, DECIDE, [first, false, ' '])).toEqual(fails('REASON_REQUIRED'));
      await run(db, people.reviewer, DECIDE, [first, false, 'التاريخ لا يظهر']);
      expect(await call(db, people.reviewer, DECIDE, [first, true, null])).toEqual(fails('ALREADY_DECIDED'));

      // The clipper reads why, but neither who nor a way to the file; the reviewer gets both.
      const [mine, theirs] = [(await audience(db, me, clip))!, (await audience(db, people.reviewer, clip))!];
      expect(mine.can_send).toBe(true);
      expect(mine.proofs[0]).toMatchObject({ status: 'refused', decision_note: 'التاريخ لا يظهر', decided_by_name: null, file: null });
      expect(theirs.proofs[0]).toMatchObject({ decided_by_name: expect.any(String), file: { mime: 'image/png' } });
      const file = theirs.proofs[0]!.file!.file_id;
      expect(await call(db, me, 'public.cmd_file_open($1)', [file])).toEqual(fails('NOT_FOUND'));
      expect((await call(db, people.reviewer, 'public.cmd_file_open($1)', [file])).ok).toBe(true);

      const second = await run<string>(db, me, SUBMIT, [clip, await proof(db, me, clip), null]);
      await run(db, people.manager, DECIDE, [second, true, null]);
      expect(await notices(db, me, 'audience.accepted')).toBe(1);
      expect((await audience(db, me, clip))?.can_send).toBe(false);
      // It decides nothing about the clip.
      expect(await one(db, 'select status::text from public.clips where id = $1', [clip])).toEqual({ status: 'submitted' });
    }));

  it('takes nothing for another’s clip, a campaign that asks nothing, a rejected clip or somebody else’s file', () =>
    within(async (db, people) => {
      const me = await clipper(db);
      const other = await clipper(db);
      const campaign = await asking(db);
      const clip = await submitClip(db, campaign, me);
      const plain = await submitClip(db, await rewardCampaign(db), me);
      expect(await call(db, other, PREPARE, [clip])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, me, PREPARE, [plain])).toEqual(fails('NOT_FOUND'));
      expect(await audience(db, me, plain)).toBeNull();
      expect(await audience(db, other, clip)).toBeNull();
      expect(await audience(db, campaign.owner, clip)).toBeNull();
      const theirs = await proof(db, people.reviewer, clip);
      expect(await call(db, me, SUBMIT, [clip, theirs, null])).toEqual(fails('UPLOAD_NOT_FOUND'));
      // A clipper's upload never becomes a reading.
      const mine = await proof(db, me, clip);
      expect(await call(db, me, 'public.cmd_view_reading_record($1, 5, now()::text, $2)', [clip, mine])).toEqual(fails('NOT_FOUND'));
      // Ten places a day, whoever calls: storage is not the clipper's to fill.
      for (let n = 1; n < 10; n += 1) await run(db, me, PREPARE, [clip]);
      expect(await call(db, me, PREPARE, [clip])).toEqual(fails('RATE_LIMITED'));
      await reject(db, people, clip);
      expect(await call(db, me, SUBMIT, [clip, mine, null])).toEqual(fails('INVALID_STATE'));
    }));

  it('BR §10 is deleted with the campaign’s other proofs, months after it was settled', () =>
    within(async (db) => {
      const me = await clipper(db);
      const campaign = await asking(db);
      const clip = await submitClip(db, campaign, me);
      const id = await run<string>(db, me, SUBMIT, [clip, await proof(db, me, clip), null]);
      const { file_id } = await one<{ file_id: string }>(db, 'select file_id from public.audience_proofs where id = $1', [id]);
      const due = async () => (await db.query('select 1 from public.expired_proofs() where file_id = $1', [file_id])).rowCount;
      expect(await due()).toBe(0);
      await db.query(`update public.campaigns set settled_at = now() - interval '7 months' where id = $1`, [campaign.id]);
      expect(await due()).toBe(1);
    }));
});

describe('BR §10 erasing an account', () => {
  const mine = (db: Db, who: string) => run<{ requested_at: string | null; blocks: string[] } | null>(db, who, 'public.my_erasure()');

  it('is asked for once, may be taken back, and is not for the agency’s staff', () =>
    within(async (db, people) => {
      const me = await clipper(db);
      expect(await mine(db, me)).toEqual({ requested_at: null, blocks: [] });
      const id = await run<string>(db, me, 'public.cmd_erasure_request()');
      expect(await run(db, me, 'public.cmd_erasure_request()')).toBe(id);
      expect(await notices(db, people.owner, 'erasure.requested')).toBe(1);
      expect(await notices(db, people.manager, 'erasure.requested')).toBe(0);
      await run(db, me, 'public.cmd_erasure_cancel()');
      expect(await call(db, me, 'public.cmd_erasure_cancel()')).toEqual(fails('INVALID_STATE'));
      expect(await call(db, people.owner, ERASE, [id])).toEqual(fails('INVALID_STATE'));
      expect(await call(db, people.reviewer, 'public.cmd_erasure_request()')).toEqual(fails('FORBIDDEN'));
      expect(await mine(db, people.reviewer)).toBeNull();
    }));

  it('waits until the person’s money, disputes and campaigns are finished', () =>
    within(async (db, people) => {
      const me = await clipper(db);
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign, me);
      await reading(db, people, clip, 10_000);
      const id = await run<string>(db, me, 'public.cmd_erasure_request()');
      expect((await mine(db, me))?.blocks).toEqual(['balance', 'campaign']);
      expect(await call(db, people.owner, ERASE, [id])).toEqual(fails('ERASURE_BLOCKED'));
      await release(db, 10);
      await settle(db, campaign);
      expect((await mine(db, me))?.blocks).toEqual(['balance']); // available to them: still theirs
      expect(await call(db, people.owner, ERASE, [id])).toEqual(fails('ERASURE_BLOCKED'));

      // The only owner of a client with a running campaign cannot leave it behind.
      const running = await rewardCampaign(db);
      expect((await mine(db, running.owner))?.blocks).toEqual(['client']);
      const second = await createUser(db, 'second');
      await db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [second, running.org]);
      expect((await mine(db, running.owner))?.blocks).toEqual([]);
    }));

  it('is the owner’s alone, just signed in; takes away who it was, and leaves the books as they were', () =>
    within(async (db, people) => {
      const me = await clipper(db);
      const campaign = await asking(db);
      const clip = await submitClip(db, campaign, me);
      await run(db, me, SUBMIT, [clip, await proof(db, me, clip), 'ملاحظة خاصة']);
      await accept(db, people, clip);
      await db.query(`update public.profiles set full_name = 'سارة الاختبار', phone = '0500000000' where id = $1`, [me]);
      await db.query(`update public.clipper_profiles set bio = 'نبذة', city = 'جدة' where user_id = $1`, [me]);
      await db.query(`insert into public.clipper_applications (user_id, answers, sample_links) values ($1, '{"why":"سارة"}', '{https://x.com/sara}')`, [me]);
      await db.query(`insert into public.inquiries (kind, full_name, email, details) select 'contact', 'سارة', email, '{"message":"سارة"}' from auth.users where id = $1`, [me]);
      const ticket = await run<string>(db, me, `public.cmd_ticket_open(null, 'account', 'سارة تسأل', 'رقمي 0500000000')`);
      await db.query(`insert into public.payout_methods (clipper_id, holder_name) values ($1, 'سارة الاختبار')`, [me]);
      await settle(db, campaign);
      const id = await run<string>(db, me, 'public.cmd_erasure_request()');
      const books = () => one(db, `select (select count(*)::int from public.ledger_entries) as entries, (select sum(balance)::text from public.ledger_balances) as total, (select count(*)::int from public.audit_log) as trail`);
      const before = (await books()) as { entries: number; total: string; trail: number };

      expect(await call(db, people.manager, ERASE, [id])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, me, ERASE, [id])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, people.owner, ERASE, [id], 'aal1')).toEqual(fails('NOT_FOUND'));
      expect(await rowsAs(db, people.manager, 'select * from public.erasure_requests_list()')).toEqual([]);
      expect((await rowsAs<{ email: string | null }>(db, people.owner, `select * from public.erasure_requests_list() where request_id = '${id}'`))[0]?.email).toContain('@');

      expect(await run(db, people.owner, ERASE, [id])).toBe(me);
      const left = await one<{ all: string }>(
        db,
        `select concat_ws(' ', to_jsonb(p), to_jsonb(k), (select jsonb_agg(to_jsonb(x)) from public.clipper_applications x where x.user_id = $1),
                (select jsonb_agg(to_jsonb(x)) from public.social_accounts x where x.clipper_id = $1), (select jsonb_agg(to_jsonb(x)) from public.payout_methods x where x.clipper_id = $1),
                (select jsonb_agg(to_jsonb(x)) from public.ticket_messages x where x.ticket_id = $2), (select to_jsonb(x) from public.support_tickets x where x.id = $2),
                (select jsonb_agg(to_jsonb(x)) from public.audience_proofs x where x.clip_id = $3),
                (select jsonb_agg(to_jsonb(x)) from public.inquiries x where x.full_name = 'سارة')) as all
           from public.profiles p join public.clipper_profiles k on k.user_id = p.id where p.id = $1`,
        [me, ticket, clip],
      );
      for (const word of ['سارة', '0500000000', 'نبذة', 'جدة', 'sara', 'ملاحظة خاصة', `h_${me.slice(0, 8)}`]) expect(left.all).not.toContain(word);
      expect(await one(db, 'select (select count(*)::int from public.notifications where user_id = $1) as notices, (select count(*)::int from public.memberships where user_id = $1) as members', [me])).toEqual({ notices: 0, members: 0 });

      // The account opens nothing any more; the clip, the entries and the trail are still there.
      expect(await call(db, me, 'public.cmd_erasure_request()')).toEqual(fails('UNAUTHENTICATED'));
      expect(await books()).toEqual({ entries: before.entries, total: before.total, trail: before.trail + 1 });
      expect(await reconcile(db)).toEqual([]);
      expect(await one(db, 'select status::text from public.clips where id = $1', [clip])).toEqual({ status: 'approved' });
      expect((await db.query('select 1 from public.expired_proofs() e join public.audience_proofs a using (file_id) where a.clip_id = $1', [clip])).rowCount).toBe(1);

      // The sign-in is removed by the server, which says so once.
      expect(await one(db, 'select public.cmd_login_closed($1) as said', [me])).toEqual({ said: true });
      expect(await one(db, 'select public.cmd_login_closed($1) as said', [me])).toEqual({ said: false });
      expect(await rowsAs(db, people.owner, `select full_name, email, status, login_closed from public.erasure_requests_list() where request_id = '${id}'`)).toEqual([
        { full_name: 'حساب محذوف', email: null, status: 'done', login_closed: true },
      ]);
      expect(await call(db, people.owner, ERASE, [id])).toEqual(fails('INVALID_STATE'));
    }));
});
