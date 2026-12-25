// The people and the work shown in the private preview (preview/README.md).
//
// Every step is the real command, called with the session of a person allowed to call it, as in
// tests/support/. Written straight into the database: the people's own rows, the demo marks, and
// clips' submission moved back, because a reading cannot be older than its clip, and older
// notices marked as read.
// Everything is invented and every amount is simulated. Only for the local stack.
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'vitest';
import { dayEndIso, dayStartIso, todayInRiyadh } from '../lib/dates';
import { addFile, as, campaignAt, sendTo, worldTerms, type WorldClient, type WorldPerson } from '../tests/support/campaign-world';
import { sampleLink } from '../tests/support/clip-world';
import { samples } from '../tests/support/sample-files';
import { addAuthenticator, adminClient, closeStackPool, createAccount, signIn, stack, stackPool } from '../tests/support/stack';

const password = process.env.DEMO_PASSWORD;
if (!password) throw new Error('DEMO_PASSWORD is not set: run preview/start.sh');
for (const address of [stack.url, stack.dbUrl]) {
  if (!['127.0.0.1', 'localhost'].includes(new URL(address).hostname)) throw new Error('The demo data goes only into the local stack.');
}

interface Account { key: string; email: string; name: string; role: string; about: string; secret?: string }
const accounts: Account[] = [];
const db = stackPool();

/** `about` is what the page of roles says of them; without it nobody signs in as this person there. */
async function person(key: string, name: string, role: string, about: string | null, rows: (id: string) => Promise<unknown>, secondStep = false): Promise<WorldPerson> {
  const email = `${key}@demo.example.test`;
  const id = await createAccount(email, password);
  await db.query('insert into public.profiles (id, full_name) values ($1, $2)', [id, name]);
  await rows(id);
  const session = await signIn(email, password);
  const secret = secondStep ? await addAuthenticator(session) : undefined;
  if (about !== null) accounts.push({ key, email, name, role, about, secret });
  return { id, email, name, session, secret };
}
const agency = (key: string, name: string, roleName: string, about: string, role: string) =>
  person(key, name, roleName, about, (id) =>
    db.query(`insert into public.memberships (user_id, org_id, roles) select $1, id, $2::public.member_role[] from public.organizations where type = 'agency'`, [id, [role]]), true);
const clipper = (key: string, name: string, role: string, about: string | null, status = 'approved', secondStep = false) =>
  person(key, name, role, about, (id) =>
    db.query(`insert into public.clipper_profiles (user_id, display_name, status, country, city, bio) values ($1, $2, $3, 'السعودية', 'الرياض', 'أقصّ حلقات البودكاست منذ سنتين.')`, [id, name, status]), secondStep);

test('demo data', async () => {
  const owner = await agency('owner', 'عبدالله', 'مالك الوكالة', 'يرى كل شيء: الفريق والإعدادات والسجل والدفتر', 'agency_owner');
  const manager = await agency('manager', 'سارة', 'مدير الحملات', 'العملاء والحملات والكليبرز والاعتراضات', 'campaign_manager');
  const reviewer = await agency('reviewer', 'فهد', 'مراجِع', 'مراجعة المقاطع وإدخال المشاهدات', 'reviewer');
  const reviewer2 = await agency('reviewer2', 'ريم', 'مراجِع ثانٍ', 'يعتمد القراءات التي أدخلها المراجِع الأول', 'reviewer');
  const finance = await agency('finance', 'هند', 'المالية', 'التمويل والسحوبات والفواتير والدفتر', 'finance');
  const finance2 = await agency('finance2', 'سعد', 'مالية ثانٍ', 'يصرف ما اعتمدته المالية الأولى', 'finance');
  await agency('community', 'دانة', 'الدعم والمجتمع', 'تذاكر الدعم وطلبات الكليبرز', 'community');

  const org = async (ar: string, en: string): Promise<string> =>
    (await db.query<{ id: string }>(`insert into public.organizations (type, name_ar, name_en, is_demo) values ('brand', $1, $2, true) returning id`, [ar, en])).rows[0]!.id;
  const orgId = await org('قهوة الضحى (تجريبي)', 'Duha Coffee (demo)');
  const client: WorldClient = {
    ...(await person('client', 'نورة', 'المعلن: مالك الحساب', 'الحملات والمقاطع والتقارير والفواتير والفريق', (id) =>
      db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [id, orgId]))),
    orgId,
  };
  await person('client-member', 'خالد', 'المعلن: عضو فريق', 'يطلب الحملات ويبدي رأيه في المقاطع، ولا يرى الفواتير', (id) =>
    db.query(`insert into public.memberships (user_id, org_id, roles, permissions) values ($1, $2, '{brand_member}', '{"request_campaign": true, "review_clips": true}')`, [id, orgId]));

  const rayan = await clipper('clipper', 'ريان', 'كليبر', 'مقاطع وأرباح وطلب سحب واعتراض', 'approved', true);
  const layan = await clipper('clipper2', 'ليان', 'كليبر ثانٍ', 'مقاطع تنتظر المراجعة، ومقطع عليه بلاغ');
  // More clippers, so that lists and totals look like a few weeks of work.
  const sultan = await clipper('sultan', 'سلطان', 'كليبر', null);
  const joud = await clipper('joud', 'جود', 'كليبر', null);
  const turki = await clipper('turki', 'تركي', 'كليبر', null);
  const hala = await clipper('hala', 'هلا', 'كليبر', null);
  const applicant = await clipper('applicant', 'لمى', 'متقدّمة للانضمام', 'تنتظر قرار الوكالة في طلبها', 'applied');
  await db.query(`insert into public.clipper_applications (user_id, answers, sample_links) values ($1, $2, $3)`, [
    applicant.id, JSON.stringify({ accounts: [{ platform: 'tiktok', handle: '@lama.clips' }] }), ['https://example.com/clips/lama-1'],
  ]);

  // ── Campaigns, one in every state ──
  const staff = { client, manager, finance, agencyOwner: owner };
  const instructions = {
    p_body_ar: 'قصّ المقطع كما هو دون تغيير في كلام المتحدث، واذكر اسم المقهى في الوصف.',
    p_body_en: 'Cut the clip as it is, without changing what the speaker says, and name the coffee house in the caption.',
    p_requirements: { hashtags: ['duha_coffee'], disclosure: true },
  };
  const day = (fromToday: number) => todayInRiyadh(new Date(Date.now() + fromToday * 86_400_000));
  const period = (from: number, to: number) => ({ starts_at: dayStartIso(day(from)), ends_at: dayEndIso(day(to)) });
  const named = (title: string, titleEn: string, category: string, objective: string, footage: string) => ({
    ...staff, title, titleEn, category, objective, footage, footageUrl: 'https://example.com/footage', instructions,
  });
  const rewards = { hold_days: 0 }; // so that the clipper has something to withdraw at once
  const dammam = await campaignAt('joined', { ...named('افتتاح فرع الدمام', 'Dammam branch opening', 'قهوة', 'دعوة سكان الدمام إلى زيارة الفرع الجديد', 'جولة في الفرع'), clipper: rayan, terms: { ...rewards, ...period(-20, 2), earning_window_days: 7, rewards_budget: 300_000 } });
  const podcast = await campaignAt('joined', { ...named('بودكاست الضحى، الموسم 2', 'Duha podcast, season 2', 'بودكاست', 'تعريف المشاهدين بالموسم الثاني من البودكاست', 'الحلقة 12 كاملة'), clipper: rayan, terms: { ...rewards, ...period(-16, 14), client_can_review: true } });
  const join = (campaignId: string, ...people: WorldPerson[]) => Promise.all(people.map((who) => as(who, 'cmd_campaign_join', { p_campaign: campaignId, p_terms_version: 1 })));
  await join(podcast.campaignId, layan, sultan, joud, turki, hala);
  await join(dammam.campaignId, sultan, joud, turki);
  const footage = await addFile(manager, podcast.campaignId, samples['video/mp4'], { kind: 'raw', title: 'أفضل لحظات الحلقة 12' });
  await as(manager, 'cmd_campaign_set_asset_visibility', { p_asset: footage, p_visible: true });
  await campaignAt('active', { ...named('قهوة الصباح مع ضيف', 'Morning coffee with a guest', 'بودكاست', 'زيادة متابعي البرنامج قبل الموسم القادم', 'الحلقة 7 كاملة'), terms: { pricing_model: 'hybrid', fixed_reward: 2_000 } });
  await campaignAt('paused', named('وصفات الصيف الباردة', 'Cold summer recipes', 'قهوة', 'تجربة الوصفات الباردة في المنزل', 'وصفة 1 إلى 6'));
  await campaignAt('approved', named('محمصتنا من الداخل', 'Inside our roastery', 'قهوة', 'إظهار مراحل تحميص البن', 'جولة المحمصة'));
  const eid = await campaignAt('in_review', named('هدايا العيد', 'Eid gifts', 'قهوة', 'التعريف بصناديق الهدايا وطريقة طلبها', 'تصوير الهدايا'));
  await as(manager, 'cmd_campaign_set_terms', { p_campaign: eid.campaignId, p_terms: worldTerms() });
  await campaignAt('in_review', named('بطولة الباريستا', 'Barista championship', 'قهوة', 'تغطية نهائي البطولة', 'النهائي كاملاً'));
  await campaignAt('draft', named('قائمة الشتاء الجديدة', 'The new winter menu', 'قهوة', 'التعريف بمشروبات الشتاء', 'تصوير القائمة'));

  // A second client, so that the agency's lists show more than one.
  const clubId = await org('نادي الحارة (تجريبي)', 'Hara Club (demo)');
  const club: WorldClient = {
    ...(await person('club', 'ماجد', 'المعلن: مالك الحساب', null, (id) =>
      db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [id, clubId]))),
    orgId: clubId,
  };
  const goals = await campaignAt('joined', {
    ...named('أهداف دوري الحي', 'Neighbourhood league goals', 'رياضة', 'جذب متابعين جدد إلى حساب النادي', 'أهداف الجولة 5'), client: club, clipper: turki,
    instructions: { ...instructions, p_body_ar: 'اعرض الهدف من بدايته، وأبقِ صوت الملعب.', p_body_en: 'Show the goal from its beginning, and keep the sound of the pitch.', p_requirements: { hashtags: ['hara_club'], disclosure: true } },
    terms: { ...rewards, ...period(-10, 11), rate_per_1000: 400, rewards_budget: 600_000 },
  });
  await join(goals.campaignId, hala, sultan);

  // ── Accounts and clips ──
  const account = async (who: WorldPerson, platform: 'tiktok' | 'youtube', handle: string) => {
    const { account_id: id } = await as<{ account_id: string }>(who, 'cmd_social_account_add', { p_platform: platform, p_handle: handle, p_consent_version: 'demo' });
    await as(who, 'cmd_social_account_request_check', { p_account: id });
    await as(reviewer, 'cmd_social_account_verify', { p_account: id, p_verified: true });
    return { id, platform, handle };
  };
  const rayanTiktok = await account(rayan, 'tiktok', 'rayan.demo');
  const rayanYoutube = await account(rayan, 'youtube', 'rayandemo');
  const layanTiktok = await account(layan, 'tiktok', 'layan.demo');
  const sultanTiktok = await account(sultan, 'tiktok', 'sultan.demo');
  const sultanYoutube = await account(sultan, 'youtube', 'sultandemo');
  const joudTiktok = await account(joud, 'tiktok', 'joud.demo');
  const joudYoutube = await account(joud, 'youtube', 'jouddemo');
  const turkiTiktok = await account(turki, 'tiktok', 'turki.demo');
  const turkiYoutube = await account(turki, 'youtube', 'turkidemo');
  const halaYoutube = await account(hala, 'youtube', 'halademo');

  const submit = async (who: WorldPerson, campaignId: string, from: { id: string; platform: 'tiktok' | 'youtube'; handle: string }, daysAgo = 0) => {
    const { clip_id: id } = await as<{ clip_id: string }>(who, 'cmd_clip_submit', { p_campaign: campaignId, p_social_account: from.id, p_url: sampleLink(from.platform, from.handle) });
    if (daysAgo > 0) await db.query(`update public.clips set submitted_at = submitted_at - make_interval(days => $2) where id = $1`, [id, daysAgo]);
    return id;
  };
  const decide = (clip: string, decision: string, reason?: string, note?: string) =>
    as(reviewer, 'cmd_clip_review', { p_clip: clip, p_decision: decision, ...(reason ? { p_reason_code: reason, p_note: note } : {}) });
  const read = async (clip: string, views: number, hoursAgo: number, approve = true) => {
    const sample = samples['image/png'];
    const { bucket, path: place } = await as<{ bucket: string; path: string }>(reviewer, 'cmd_view_proof_prepare', { p_clip: clip, p_mime: sample.mimeType, p_size: sample.buffer.length });
    await sendTo(reviewer, bucket, place, sample);
    const { snapshot_id: id } = await as<{ snapshot_id: string }>(reviewer, 'cmd_view_reading_record', {
      p_clip: clip, p_views: views, p_captured_at: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(), p_path: place,
    });
    if (approve) await as(reviewer2, 'cmd_view_reading_approve', { p_snapshot: id });
  };

  /** An accepted clip and its readings, oldest first: views and how many hours ago they were read. */
  const accepted = async (who: WorldPerson, campaignId: string, from: { id: string; platform: 'tiktok' | 'youtube'; handle: string }, daysAgo: number, ...readings: Array<[views: number, hoursAgo: number]>) => {
    const clip = await submit(who, campaignId, from, daysAgo);
    await decide(clip, 'approve');
    for (const [views, hoursAgo] of readings) await read(clip, views, hoursAgo);
    return clip;
  };
  await accepted(sultan, dammam.campaignId, sultanTiktok, 9, [51_200, 150], [88_300, 62]);
  await accepted(joud, dammam.campaignId, joudYoutube, 9, [47_200, 61]);
  await accepted(turki, dammam.campaignId, turkiTiktok, 8, [19_800, 57]);

  const best = await submit(rayan, dammam.campaignId, rayanTiktok, 9);
  const second = await submit(rayan, dammam.campaignId, rayanYoutube, 8);
  await decide(best, 'approve');
  await decide(second, 'approve');
  await read(best, 18_400, 110);
  await read(best, 42_600, 60);
  await read(second, 27_300, 58);
  await accepted(sultan, podcast.campaignId, sultanTiktok, 12, [38_200, 200], [71_500, 120], [96_400, 30]);
  await accepted(joud, podcast.campaignId, joudYoutube, 11, [22_000, 180], [64_800, 49]);
  await accepted(rayan, podcast.campaignId, rayanTiktok, 10, [24_500, 170], [58_900, 44]);
  await accepted(turki, podcast.campaignId, turkiTiktok, 9, [17_300, 150], [52_700, 27]);
  await accepted(hala, podcast.campaignId, halaYoutube, 7, [44_100, 40]);
  await accepted(joud, podcast.campaignId, joudTiktok, 5, [35_900, 25]);
  await accepted(sultan, podcast.campaignId, sultanYoutube, 6, [29_600, 29]);
  await accepted(turki, podcast.campaignId, turkiYoutube, 3, [12_400, 19]);
  await accepted(turki, goals.campaignId, turkiYoutube, 6, [33_700, 90], [81_500, 22]);
  await accepted(hala, goals.campaignId, halaYoutube, 5, [46_300, 21]);
  await accepted(sultan, goals.campaignId, sultanTiktok, 4, [27_900, 20]);
  const third = await submit(rayan, podcast.campaignId, rayanTiktok, 4);
  await decide(third, 'approve');
  await read(third, 31_000, 50);
  const fourth = await submit(rayan, podcast.campaignId, rayanYoutube, 3);
  await decide(fourth, 'approve');
  await read(fourth, 9_700, 5, false); // waits for the second reviewer
  const refused = await submit(rayan, podcast.campaignId, rayanTiktok, 2);
  await decide(refused, 'reject', 'R1', 'المقطع من حلقة خارج الحملة.');
  await as(rayan, 'cmd_appeal_open', { p_clip: refused, p_body: 'المقطع من الحلقة 12 المعتمدة نفسها، وتاريخ نشره واضح.' });
  const toFix = await submit(layan, podcast.campaignId, layanTiktok, 1);
  await decide(toFix, 'request_changes', 'F1', 'أضف وسم الحملة إلى وصف المقطع.');
  // The flag is on the second clipper: an open one would hold back the first clipper's withdrawal.
  const doubtful = await submit(layan, podcast.campaignId, layanTiktok, 4);
  await decide(doubtful, 'approve');
  await read(doubtful, 22_000, 50);
  await read(doubtful, 15_000, 20); // fewer than before: opens a flag by itself
  const seen = await submit(layan, podcast.campaignId, layanTiktok);
  await as(client, 'cmd_clip_client_review', { p_clip: seen, p_decision: 'approve', p_note: 'بداية قوية، وهذا ما نريده.' });
  await submit(layan, podcast.campaignId, layanTiktok);
  await submit(joud, podcast.campaignId, joudTiktok, 1);
  await submit(hala, goals.campaignId, halaYoutube);

  // ── A withdrawal that waits for finance, and a settled campaign ──
  const { error } = await adminClient().rpc('cmd_run_due_rewards');
  if (error) throw new Error(error.message);
  await as(rayan, 'cmd_payout_method_add', { p_holder_name: 'ريان التجريبي' });
  const { rows: [method] } = await db.query<{ id: string }>('select id from public.payout_methods where clipper_id = $1', [rayan.id]);
  await as(finance, 'cmd_payout_method_decide', { p_method: method!.id, p_verified: true, p_note: null });
  // One already sent, by two different people of the finance team, and one that waits.
  const paid = await as<string>(rayan, 'cmd_withdrawal_request', { p_amount: 15_000, p_method: method!.id, p_idempotency_key: randomUUID() });
  await as(finance, 'cmd_withdrawal_approve', { p_withdrawal: paid });
  await as(finance2, 'cmd_withdrawal_pay', { p_withdrawal: paid, p_reference: 'DEMO-1001' });
  await as(rayan, 'cmd_withdrawal_request', { p_amount: 25_000, p_method: method!.id, p_idempotency_key: randomUUID() });
  await db.query(`update public.campaigns set is_demo = true where not is_demo`);
  await as(manager, 'cmd_campaign_complete', { p_campaign: dammam.campaignId });
  await as(finance, 'cmd_campaign_settle', { p_campaign: dammam.campaignId });

  // ── Support and guides ──
  const ticket = await as<string>(rayan, 'cmd_ticket_open', { p_org: null, p_category: 'clip', p_subject: 'مقطع لم يظهر في القائمة', p_body: 'أرسلت المقطع أمس ولم يظهر في القائمة. هل وصل؟' });
  await as(manager, 'cmd_ticket_reply', { p_ticket: ticket, p_body: 'نعم وصل، وهو عند المراجعة الآن.' });
  await as(client, 'cmd_ticket_open', { p_org: orgId, p_category: 'report', p_subject: 'سؤال عن أرقام التقرير', p_body: 'هل تشمل المشاهدات القراءات غير المعتمدة؟' });
  const guide = `insert into public.learning_articles (slug, audience, title_ar, title_en, body_ar, body_en, published, sort) values ($1, $2, $3, $4, $5, $6, true, 1)`;
  await db.query(guide, ['what-gets-accepted', 'clipper', 'ما الذي يُقبل من المقاطع؟', 'What gets accepted?', 'ابدأ بأقوى لحظة.\n\nالتزم بشروط الحملة.', 'Open with the strongest moment.\n\nKeep to the campaign’s rules.']);
  await db.query(guide, ['when-is-the-report', 'brand', 'متى يصل التقرير؟', 'When does the report arrive?', 'بعد تسوية الحملة مباشرة.', 'As soon as the campaign is settled.']);

  // What happened before the last few hours was read already; the rest still waits.
  await db.query(`update public.notifications n set read_at = now() where n.read_at is null and n.id not in (
    select m.id from (select id, row_number() over (partition by user_id order by created_at desc) as place from public.notifications) m where m.place <= 3)`);

  writeFileSync(path.join(import.meta.dirname, '.accounts.json'), JSON.stringify({ password, accounts }, null, 2), { mode: 0o600 });
  await closeStackPool();
});
