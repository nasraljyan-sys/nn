// Fills the LOCAL stack with the volumes of TEST-PLAN §8, to measure speed on them:
// 200 campaigns, 500 clippers, 10,000 clips, 100,000 readings and about 200,000 ledger entries.
//
//   npx supabase db reset --no-seed && npm run db:bulk
//
// Rewards go through the system's own functions, so the ledger is as it would really be; the
// readings before the last are written already approved. Everything is demo data and simulated
// money. It refuses any database that is not on this machine.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile(path.join(root, '.env.local'));
} catch {
  // optional file
}
const connectionString = process.env.SUPABASE_DB_URL;
if (!connectionString || !['127.0.0.1', 'localhost'].includes(new URL(connectionString).hostname)) {
  console.error('SUPABASE_DB_URL must point at the local stack (npm run env:local).');
  process.exit(1);
}
const WORKERS = 3;

const base = `
create schema bulk;
create table bulk.clippers as select n, gen_random_uuid() as id from generate_series(1, 500) n;
create table bulk.brands as select n, gen_random_uuid() as id from generate_series(1, 40) n;
-- The first client holds campaigns 1 and 41, 81 … ; campaign 1 is the large one.
create table bulk.campaigns as select n, gen_random_uuid() as id, (n - 1) % 40 + 1 as brand from generate_series(1, 200) n;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at,
                        raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change, email_change_token_new)
select id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bulk-clipper-' || n || '@example.test', '', now(), now(), now(),
       '{"provider":"email","providers":["email"]}', '{}', '', '', '', '' from bulk.clippers;
insert into public.profiles (id, full_name) select id, 'كليبر تجريبي ' || n from bulk.clippers;
insert into public.clipper_profiles (user_id, display_name, status) select id, 'كليبر تجريبي ' || n, 'approved' from bulk.clippers;
insert into public.social_accounts (clipper_id, platform, handle, verified_at) select id, 'tiktok', 'bulk_' || n, now() from bulk.clippers;
insert into public.organizations (id, type, name_ar, name_en, is_demo) select id, 'brand', 'عميل تجريبي ' || n, 'Demo client ' || n, true from bulk.brands;

insert into public.campaigns (id, org_id, title_ar, title_en, platforms, status, pricing_model, rate_per_1000, min_views, hold_days, earning_window_days,
                              rewards_budget, fee_amount, starts_at, ends_at, current_terms_version, is_demo)
select c.id, b.id, 'حملة تجريبية ' || c.n, 'Demo campaign ' || c.n, '{tiktok}', 'active', 'cpm', 500, 1000, 3, 30, 500000000, 0,
       now() - interval '40 days', now() + interval '40 days', 1, true
  from bulk.campaigns c join bulk.brands b on b.n = c.brand;
insert into public.campaign_terms_versions (campaign_id, version, body_ar, terms)
select id, 1, 'تعليمات تجريبية', '{"pricing_model":"cpm","rate_per_1000":500,"fixed_reward":null,"min_views":1000,"clip_cap":null,"clipper_cap":null,"hold_days":3,"earning_window_days":30}' from bulk.campaigns;
select internal.ledger_transfer('funding_recorded', 'bulk-in-' || b.id, internal.ledger_account('external'), internal.ledger_account('client_funding', b.id), 2500000000, true)
  from bulk.brands b;
select internal.ledger_transfer('campaign_funded', 'bulk-to-' || c.id, internal.ledger_account('client_funding', b.id),
         internal.ledger_account('campaign_budget', null, c.id), 500000000, true, null, c.id)
  from bulk.campaigns c join bulk.brands b on b.n = c.brand;

-- Clip 1 to 2,000 in the large campaign, 200 of them by the first clipper; the rest spread out.
create table bulk.clips as
  select n, gen_random_uuid() as id,
         case when n <= 2000 then 1 else (n - 2001) % 199 + 2 end as campaign,
         case when n <= 200 then 1 else (n * 7) % 499 + 2 end as clipper,
         (case when n % 20 < 16 then 'approved' when n % 20 < 18 then 'in_review' when n % 20 = 18 then 'needs_changes' else 'rejected' end)::public.clip_status as status,
         now() - make_interval(hours => 300 + (n * 13) % 300) as at
    from generate_series(1, 10000) n;
insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version)
select distinct c.id, p.id, 1 from bulk.clips k join bulk.campaigns c on c.n = k.campaign join bulk.clippers p on p.n = k.clipper;
insert into public.clips (id, campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version, status, submitted_at, is_demo)
select k.id, c.id, p.id, a.id, 'tiktok', 'https://www.tiktok.com/@bulk_' || p.n || '/video/' || (7000000000000000000 + k.n), (7000000000000000000 + k.n)::text, 1, k.status, k.at, true
  from bulk.clips k join bulk.campaigns c on c.n = k.campaign join bulk.clippers p on p.n = k.clipper join public.social_accounts a on a.clipper_id = p.id;
create table bulk.readings as
  select gen_random_uuid() as id, k.id as clip_id, k.n, r, (r * (1000 + (k.n * 37) % 4000))::bigint as views, k.at + make_interval(hours => r * 24) as at, k.status
    from bulk.clips k cross join generate_series(1, 10) r;
insert into public.view_snapshots (id, clip_id, views, source, captured_at, status, counted, approved_at, created_at)
select id, clip_id, views, 'api', at, 'approved', status <> 'rejected', at, at from bulk.readings;
create index on bulk.readings (n, r);
analyze;
`;

const rewards = (worker) => `
do $$
declare v record;
begin
  for v in select x.id, x.clip_id, x.views, x.at from bulk.readings x where x.n % ${WORKERS} = ${worker} and x.status <> 'rejected' order by x.n, x.r loop
    update public.clips set approved_views = v.views, last_snapshot_at = v.at where id = v.clip_id;
    perform internal.reward_recompute(v.clip_id, v.id);
    commit;
  end loop;
end $$;`;

const release = `
do $$
begin
  for i in 1 .. 50 loop
    perform internal.rewards_run_due(now() + interval '10 days');
    commit;
  end loop;
end $$;`;

const clients = await Promise.all(
  Array.from({ length: WORKERS }, async () => {
    const client = new pg.Client({ connectionString });
    await client.connect();
    await client.query('set synchronous_commit = off');
    return client;
  }),
);
const [first] = clients;
const step = async (name, work) => {
  const from = Date.now();
  await work();
  console.log(`${name}: ${((Date.now() - from) / 1000).toFixed(1)} s`);
};
try {
  await step('people, campaigns, clips, readings', () => first.query(base));
  await step('rewards', () => Promise.all(clients.map((client, worker) => client.query(rewards(worker)))));
  await step('releases', () => first.query(release));
  await first.query('drop schema bulk cascade');
  await first.query('vacuum analyze');
  const { rows } = await first.query(`select (select count(*) from public.campaigns)::int as campaigns, (select count(*) from public.clipper_profiles)::int as clippers,
    (select count(*) from public.clips)::int as clips, (select count(*) from public.view_snapshots)::int as readings, (select count(*) from public.ledger_entries)::int as entries`);
  console.log(rows[0]);
} finally {
  await Promise.all(clients.map((client) => client.end()));
}
