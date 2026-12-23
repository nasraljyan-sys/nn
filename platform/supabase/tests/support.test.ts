// What people are told, how they write to the agency, and what they learn from (0028):
// notifications and their texts, e-mail behind a closed door, tickets, articles.
import { afterAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { closePool, createBrand, createUser, one, rolledBack } from './helpers';
import { acceptedClip, call, clipper, rewardCampaign, rowsAs, run, staff, submitClip, type Staff } from './reward-scene';

afterAll(closePool);

interface People extends Staff {
  owner: string;
  community: string;
  community2: string;
}
async function agency(db: Db): Promise<People> {
  const people = await staff(db);
  const join = async (role: string) => {
    const user = await createUser(db, role);
    await db.query(`insert into public.memberships (user_id, org_id, roles) select $1, id, array[$2]::public.member_role[] from public.organizations where type = 'agency'`, [user, role]);
    return user;
  };
  return { ...people, owner: await join('agency_owner'), community: await join('community'), community2: await join('community') };
}
const within = (fn: (db: Db, people: People) => Promise<void>) => rolledBack(async (db) => fn(db, await agency(db)));
const fails = (code: string, detail?: string) => (detail === undefined ? expect.objectContaining({ ok: false, code }) : { ok: false, code, detail });

interface Notice {
  id: string;
  kind: string;
  title_ar: string;
  title_en: string | null;
  body_ar: string | null;
  link: string | null;
  read_at: string | null;
}
const notices = async (db: Db, who: string, kind?: string) =>
  (await db.query<Notice>('select * from public.notifications where user_id = $1 and ($2::text is null or kind = $2) order by created_at desc, id', [who, kind ?? null])).rows;
const tell = (db: Db, who: string, kind: string, title = 'عنوان', link: string | null = '/clipper') =>
  db.query('insert into public.notifications (user_id, kind, title_ar, title_en, link) values ($1, $2, $3, $3, $4)', [who, kind, title, link]);

const OPEN = 'public.cmd_ticket_open($1, $2, $3, $4)';
const REPLY = 'public.cmd_ticket_reply($1, $2, $3)';
const STATUS = 'public.cmd_ticket_set_status($1, $2::public.ticket_status)';
const ASSIGN = 'public.cmd_ticket_assign($1, $2)';
const TEMPLATE = 'public.cmd_template_save($1, $2::public.notification_channel, $3, $4, $5, $6, $7)';
const ticket = async (db: Db, id: string) => one<{ status: string; assigned_to: string | null; waiting: boolean; answered: boolean }>(db, 'select status::text, assigned_to, waiting_since is not null as waiting, first_response_at is not null as answered from public.support_tickets where id = $1', [id]);

describe('who is told of what (BR §9)', () => {
  it('knows every event the commands write, and its panel is where the link leads', () =>
    within(async (db) => {
      const { rows: sources } = await db.query<{ body: string }>(`select p.prosrc as body from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'internal')`);
      const { rows: events } = await db.query<{ kind: string; panel: string; has_code: boolean }>('select * from internal.notification_events()');
      const known = new Map(events.map((event) => [event.kind, event]));
      expect(known.size).toBe(events.length);
      const written = new Set<string>();
      for (const { body } of sources) {
        for (const match of body.matchAll(/internal\.(?:notify(?:_agency|_brand|_billing)?|ticket_tell_agency)\((?:[^;]*?)'([a-z_]+\.[a-z0-9_]+)'/g)) written.add(match[1] as string);
      }
      expect(written.size).toBeGreaterThan(35);
      // Two names are completed by the command: the budget's percentage and the application's decision.
      const partial = ['campaign.budget_', 'clipper.application_'];
      expect([...written].filter((kind) => !known.has(kind) && !partial.includes(kind))).toEqual([]);
      expect(events.filter(({ kind }) => partial.some((start) => kind.startsWith(start))).length).toBe(4);
    }));

  it('tells the clippers of a campaign, and only them, that it stopped, runs again and ended', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const inside = await one<{ clipper_id: string }>(db, `select clipper_id from public.clips where id = $1`, [await submitClip(db, campaign)]);
      const outside = await clipper(db);
      const { rowCount } = await db.query(`insert into public.campaign_participants (campaign_id, clipper_id, status, accepted_terms_version) values ($1, $2, 'joined', 1) on conflict do nothing`, [campaign.id, inside.clipper_id]);
      expect(rowCount).toBeLessThanOrEqual(1);
      await run(db, people.manager, 'public.cmd_campaign_pause($1, $2)', [campaign.id, 'مراجعة سبب داخلي']);
      await run(db, people.manager, 'public.cmd_campaign_resume($1)', [campaign.id]);
      const kinds = (await notices(db, inside.clipper_id)).filter((n) => n.kind.endsWith('_for_clippers'));
      expect(kinds.map((n) => n.kind).sort()).toEqual(['campaign.paused_for_clippers', 'campaign.resumed_for_clippers']);
      expect(kinds.every((n) => n.link === `/clipper/campaigns/${campaign.id}` && !n.title_ar.includes('داخلي'))).toBe(true);
      expect(await notices(db, outside)).toEqual([]);
    }));

  it('tells the people who follow requests of a new one from the site, and nobody else', () =>
    within(async (db, people) => {
      await db.query(`select public.cmd_submit_inquiry('campaign', 'سارة', 'sara@example.test', null, null, '{"goal":"انتشار"}'::jsonb, 'ar')`);
      for (const who of [people.owner, people.community, people.manager]) expect(await notices(db, who, 'inquiry.received'), who).toHaveLength(1);
      for (const who of [people.finance, people.reviewer]) expect(await notices(db, who, 'inquiry.received'), who).toHaveLength(0);
    }));
});

describe('reading them', () => {
  it('shows a person their own, by panel, marks one or all read, and says where one leads', () =>
    within(async (db, people) => {
      const who = await clipper(db);
      const other = await clipper(db);
      await tell(db, who, 'clip.approved', 'قُبل مقطعك', '/clipper/clips/1');
      await tell(db, who, 'campaign.removed', 'أُخرجت', null);
      await tell(db, who, 'invoice.issued', 'فاتورة', '/brand/billing/1');
      await tell(db, other, 'clip.approved');
      const mine = (panel: string, unread = false) => rowsAs<{ id: string; kind: string }>(db, who, 'select * from public.my_notifications($1, $2)', [panel, unread]);
      expect((await mine('clipper')).map((n) => n.kind).sort()).toEqual(['campaign.removed', 'clip.approved']);
      expect((await mine('brand')).map((n) => n.kind)).toEqual(['invoice.issued']);
      expect(await run(db, who, 'public.my_unread()', [])).toEqual({ clipper: 2, brand: 1 });
      const first = (await mine('clipper')).find((n) => n.kind === 'clip.approved') as { id: string };
      const READ = 'public.cmd_notifications_read($1, $2)';
      expect(await call(db, other, READ, [first.id, null])).toEqual(fails('NOT_FOUND'));
      expect(await run(db, who, READ, [first.id, null])).toBe('/clipper/clips/1');
      expect(await mine('clipper', true)).toHaveLength(1);
      await run(db, who, READ, [null, 'clipper']);
      expect(await run(db, who, 'public.my_unread()', [])).toEqual({ brand: 1 });
      expect(await run(db, other, 'public.my_unread()', [])).toEqual({ clipper: 1 });
      // The agency's notifications need the second step, like everything of the agency.
      await tell(db, people.finance, 'withdrawal.requested', 'طلب', '/admin/withdrawals');
      expect(await call(db, people.finance, 'public.my_unread()', [], 'aal1')).toEqual({ ok: true, value: {} });
    }));
});

describe('texts the owner writes', () => {
  it('replace the built-in ones from then on, with the code filled in, and can be taken back', () =>
    within(async (db, people) => {
      const who = await clipper(db);
      const save = (by: string, values: unknown[]) => call(db, by, TEMPLATE, values);
      const good = ['campaign.terms_updated', 'in_app', 'اقرأ التعليمات الجديدة ({code})', null, 'قبل تسليم مقطعك القادم.', null, true];
      expect(await save(people.community, good)).toEqual(fails('FORBIDDEN'));
      expect(await save(who, good)).toEqual(fails('NOT_FOUND'));
      expect(await save(people.owner, ['no.such', ...good.slice(1)])).toEqual(fails('NOT_FOUND'));
      expect(await save(people.owner, [good[0], good[1], 'مرحباً {name}', null, '', null, true])).toEqual(fails('VALIDATION_FAILED', 'subject_ar'));
      // An event that names nothing has no code to fill in.
      expect(await save(people.owner, ['clip.approved', 'in_app', 'قُبل {code}', null, '', null, true])).toEqual(fails('VALIDATION_FAILED', 'subject_ar'));
      expect(await save(people.owner, ['clip.approved', 'email', 'قُبل', null, '', null, true])).toEqual(fails('VALIDATION_FAILED', 'body_ar'));
      expect((await save(people.owner, good)).ok).toBe(true);
      const send = () => tell(db, who, 'campaign.terms_updated', 'تحديث على تعليمات الحملة: CM-0007');
      await send();
      const [written] = await notices(db, who);
      expect(written).toMatchObject({ title_ar: 'اقرأ التعليمات الجديدة (CM-0007)', title_en: 'اقرأ التعليمات الجديدة (CM-0007)', body_ar: 'قبل تسليم مقطعك القادم.' });
      await run(db, people.owner, 'public.cmd_template_reset($1, $2::public.notification_channel)', ['campaign.terms_updated', 'in_app']);
      await db.query('delete from public.notifications where user_id = $1', [who]);
      await send();
      expect((await notices(db, who))[0]).toMatchObject({ title_ar: 'تحديث على تعليمات الحملة: CM-0007', body_ar: null });
    }));

  it('send no e-mail while no provider is chosen, and one for each event with a text once it is', () =>
    within(async (db, people) => {
      const who = await clipper(db);
      const claim = async () => (await db.query<{ notification_id: string; email: string; subject: string; link: string }>('select * from public.cmd_emails_claim(10)')).rows;
      await run(db, people.owner, TEMPLATE, ['clip.approved', 'email', 'قُبل مقطعك', 'Accepted', 'افتح لوحتك.', null, true]);
      await tell(db, who, 'clip.approved');
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.email_deliveries where notification_id in (select id from public.notifications where user_id = $1)', [who])).n).toBe(0);
      expect(await claim()).toEqual([]);
      expect(await call(db, people.owner, 'public.cmd_setting_update($1, $2::jsonb)', ['email_provider', '"mailpit"'])).toEqual(fails('SETTING_LOCKED'));

      await db.query(`update public.settings set value = '"mailpit"' where key = 'email_provider'`);
      await tell(db, who, 'clip.approved', 'قُبل مقطعك', '/clipper/clips/9');
      await tell(db, who, 'clip.rejected');                                  // no e-mail text: none
      const [mail, ...rest] = await claim();
      expect(rest).toEqual([]);
      expect(mail).toMatchObject({ subject: 'قُبل مقطعك', body: 'افتح لوحتك.', locale: 'ar', link: '/clipper/clips/9' });
      expect(await claim()).toEqual([]);                                     // taken once
      const done = (sent: boolean) => db.query('select public.cmd_email_done($1, $2, $3)', [mail?.notification_id, sent, 'refused']);
      await done(false);
      expect(await claim()).toHaveLength(1);
      await done(true);
      expect(await claim()).toEqual([]);
    }));
});

describe('support', () => {
  it('runs between the writer and the agency: open, answered, solved, written in again, closed', () =>
    within(async (db, people) => {
      const who = await clipper(db);
      const id = await run<string>(db, who, OPEN, [null, 'reward', 'متى تصل المكافأة؟', 'سلّمت مقطعي قبل يومين.']);
      expect(await run(db, who, OPEN, [null, 'reward', 'متى تصل المكافأة؟', 'سلّمت مقطعي قبل يومين.']), 'the same words are the same ticket').toBe(id);
      expect(await ticket(db, id)).toEqual({ status: 'open', assigned_to: null, waiting: true, answered: false });
      expect(await notices(db, people.community, 'ticket.opened')).toHaveLength(1);
      expect(await notices(db, people.manager, 'ticket.opened'), "a clipper's ticket is the community's").toHaveLength(0);

      await run(db, people.community, REPLY, [id, 'المدة ثلاثة أيام.', false]);
      expect(await ticket(db, id)).toEqual({ status: 'pending', assigned_to: people.community, waiting: false, answered: true });
      expect(await notices(db, who, 'ticket.answered')).toMatchObject([{ link: `/clipper/support/${id}` }]);
      await run(db, people.community2, REPLY, [id, 'كليبر جديد، راقبوا طلباته', true]);

      const seen = await run<{ messages: { body: string; author: string | null; from_agency: boolean }[]; agency: unknown }>(db, who, 'public.ticket_detail($1)', [id]);
      expect(seen.agency).toBeNull();
      expect(seen.messages.map((m) => [m.from_agency, m.author !== null])).toEqual([[false, true], [true, false]]);
      expect((await run<{ messages: unknown[] }>(db, people.community2, 'public.ticket_detail($1)', [id])).messages).toHaveLength(3);
      expect(await notices(db, who, 'ticket.answered'), 'a note tells nobody').toHaveLength(1);

      await run(db, who, STATUS, [id, 'resolved']);
      await run(db, who, REPLY, [id, 'بقي سؤال.', false]);
      expect((await ticket(db, id)).status).toBe('open');
      expect(await notices(db, people.community, 'ticket.message'), 'the first notice is still unread').toHaveLength(0);
      expect(await call(db, who, STATUS, [id, 'closed'])).toEqual(fails('FORBIDDEN'));
      await run(db, people.community, STATUS, [id, 'closed']);
      expect(await call(db, who, REPLY, [id, 'مرة أخرى', false])).toEqual(fails('INVALID_STATE'));
    }));

  it('is closed to everyone else, and to a writer who left the client', () =>
    within(async (db, people) => {
      const brand = await createBrand(db);
      const member = await createUser(db);
      await db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_member}')`, [member, brand]);
      const id = await run<string>(db, member, OPEN, [brand, 'campaign', 'سؤال عن الحملة', 'متى تبدأ؟']);
      expect(await notices(db, people.manager, 'ticket.opened')).toHaveLength(1);
      const stranger = await clipper(db);
      for (const who of [stranger, people.finance, people.reviewer]) {
        expect(await run(db, who, 'public.ticket_detail($1)', [id]), who).toBeNull();
        expect(await call(db, who, REPLY, [id, 'مرحباً', false]), who).toEqual(fails('NOT_FOUND'));
      }
      expect(await call(db, member, REPLY, [id, 'ملاحظة', true])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, member, ASSIGN, [id, people.manager])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, stranger, OPEN, [brand, 'campaign', 'سؤال', 'نص الرسالة'])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, member, OPEN, [null, 'other', 'سؤال', 'نص الرسالة'])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, member, OPEN, [brand, 'withdrawal', 'سؤال', 'نص الرسالة'])).toEqual(fails('VALIDATION_FAILED', 'category'));

      expect(await call(db, people.manager, ASSIGN, [id, people.finance])).toEqual(fails('VALIDATION_FAILED', 'member'));
      await run(db, people.manager, ASSIGN, [id, people.community]);
      expect(await notices(db, people.community, 'ticket.assigned')).toHaveLength(1);
      // From now on its messages reach the person it was given to.
      await db.query('update public.notifications set read_at = now()');
      await run(db, member, REPLY, [id, 'أي جديد؟', false]);
      expect(await notices(db, people.community, 'ticket.message')).toHaveLength(1);
      expect(await notices(db, people.manager, 'ticket.message')).toHaveLength(0);

      await db.query('delete from public.memberships where user_id = $1', [member]);
      expect(await run(db, member, 'public.ticket_detail($1)', [id])).toBeNull();
      expect(await call(db, member, REPLY, [id, 'ما زلت هنا', false])).toEqual(fails('NOT_FOUND'));
      expect(await rowsAs(db, member, 'select id from public.support_tickets', [])).toEqual([]);
    }));

  it('keeps the team’s notes from somebody of the agency who wrote the ticket for a client', () =>
    within(async (db, people) => {
      const both = await createUser(db);
      const brand = await createBrand(db);
      await db.query(`insert into public.memberships (user_id, org_id, roles) select $1, id, '{community}' from public.organizations where type = 'agency'`, [both]);
      await db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_member}')`, [both, brand]);
      const id = await run<string>(db, both, OPEN, [brand, 'other', 'سؤال', 'نص الرسالة']);
      await run(db, people.community, REPLY, [id, 'ملاحظة عنه', true]);
      const read = 'select body from public.ticket_messages where ticket_id = $1';
      expect(await rowsAs(db, both, read, [id])).toEqual([{ body: 'نص الرسالة' }]);
      expect(await rowsAs(db, people.community, read, [id])).toHaveLength(2);
      expect((await run<{ agency: unknown }>(db, both, 'public.ticket_detail($1)', [id])).agency).toBeNull();
    }));

  it('limits how many tickets a person opens, and stands in the operations room while it waits', () =>
    within(async (db, people) => {
      const who = await clipper(db);
      for (let n = 0; n < 10; n += 1) await run(db, who, OPEN, [null, 'other', `سؤال رقم ${n}`, 'نص الرسالة']);
      expect(await call(db, who, OPEN, [null, 'other', 'واحد آخر', 'نص الرسالة'])).toEqual(fails('RATE_LIMITED'));
      const { queues } = await run<{ queues: { queue: string; count: number }[] }>(db, people.community, 'public.operations_overview()', []);
      expect(queues.find((q) => q.queue === 'tickets')?.count).toBeGreaterThanOrEqual(10);
    }));
});

describe('the learning centre', () => {
  it('is written by the community team and read once published, by its own audience', () =>
    within(async (db, people) => {
      const who = await clipper(db);
      await acceptedClip(db, people, await rewardCampaign(db));
      const SAVE = 'public.cmd_article_save($1, $2::public.article_audience, $3, $4, $5, $6, $7)';
      const words = [null, 'clipper', 'كيف تُقبل مقاطعك', null, 'اقرأ تعليمات الحملة أولاً.', null, 10];
      expect(await call(db, people.finance, SAVE, words)).toEqual(fails('FORBIDDEN'));
      expect(await call(db, people.community, SAVE, [null, 'clipper', 'كيف', null, 'قصير', null, 1])).toEqual(fails('VALIDATION_FAILED', 'text_ar'));
      const id = await run<string>(db, people.community, SAVE, words);
      const read = (by: string) => rowsAs<{ id: string }>(db, by, 'select id from public.learning_articles where id = $1', [id]);
      expect(await read(who)).toEqual([]);
      const PUBLISH = 'public.cmd_article_publish($1, $2)';
      expect(await call(db, who, PUBLISH, [id, true])).toEqual(fails('NOT_FOUND'));
      await run(db, people.community, PUBLISH, [id, true]);
      expect(await read(who)).toHaveLength(1);
      await run(db, people.community, SAVE, [id, 'brand', ...words.slice(2)]);
      expect(await read(who)).toEqual([]);
    }));
});
