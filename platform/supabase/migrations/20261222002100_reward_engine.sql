-- Clip Mode · 0021 · Reckoning rewards (BUSINESS-RULES §5, §6.3 to 6.6). All money is simulated (D7).
--
-- One function holds the whole formula (internal.reward_target) and one moves the money
-- (internal.reward_recompute). It is run when a clip is born, accepted, or has a higher
-- approved reading, and each time it works out the clip's full reward afresh and moves only
-- the difference (BR-5.1). Rounding happens once, in the formula, downwards to the halala
-- (BR-5.7): differences of whole amounts leave nothing to round.
--
--   1. holds: every accrual waits a while before it can be withdrawn (BR-5.5);
--   2. the formula and the engine;
--   3. what sets it off: a clip is born, or changes state;
--   4. the periodic release;
--   5. the readers for finance and campaign managers.
--
-- Lock order: 0020. The ledger is written through internal.ledger_post alone.

-- ── 1. Holds ───────────────────────────────────────────────────────────────

create table public.reward_holds (
  id              uuid primary key default gen_random_uuid(),
  clip_id         uuid not null references public.clips (id) on delete restrict,
  campaign_id     uuid not null references public.campaigns (id) on delete restrict,
  clipper_id      uuid not null references public.clipper_profiles (user_id) on delete restrict,
  -- The reading that earned it; null when the acceptance itself did.
  snapshot_id     uuid references public.view_snapshots (id) on delete restrict,
  accrual_txn_id  uuid not null unique references public.ledger_transactions (id) on delete restrict,
  amount          bigint not null check (amount > 0),
  status          text not null default 'held' check (status in ('held', 'released', 'reversed')),
  release_at      timestamptz not null,
  released_at     timestamptz,
  release_txn_id  uuid unique references public.ledger_transactions (id) on delete restrict,
  reversal_id     uuid,                          -- FK in 0022
  is_simulated    boolean not null,
  created_at      timestamptz not null default clock_timestamp()
);
create index reward_holds_due on public.reward_holds (release_at) where status = 'held';
create index reward_holds_clip on public.reward_holds (clip_id);
create index reward_holds_clipper on public.reward_holds (clipper_id, status);

create function internal.reward_holds_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'IMMUTABLE_RECORD' using detail = 'a hold cannot be deleted';
  end if;
  if (new.id, new.clip_id, new.campaign_id, new.clipper_id, new.accrual_txn_id, new.amount, new.release_at, new.is_simulated, new.created_at)
       is distinct from (old.id, old.clip_id, old.campaign_id, old.clipper_id, old.accrual_txn_id, old.amount, old.release_at, old.is_simulated, old.created_at)
     or new.snapshot_id is distinct from old.snapshot_id
     or not ((old.status = 'held' and new.status in ('released', 'reversed')) or (old.status = 'released' and new.status = 'reversed'))
     or (old.release_txn_id is not null and new.release_txn_id is distinct from old.release_txn_id)
     or (old.released_at is not null and new.released_at is distinct from old.released_at) then
    raise exception 'IMMUTABLE_RECORD' using detail = 'a hold is released or reversed, never rewritten';
  end if;
  return new;
end $$;
create trigger reward_holds_guard before update or delete on public.reward_holds
  for each row execute function internal.reward_holds_guard();
create trigger reward_holds_no_truncate before truncate on public.reward_holds
  for each statement execute function internal.forbid_mutation();

alter table public.reward_holds enable row level security;
revoke all on public.reward_holds from anon, authenticated;
grant select on public.reward_holds to authenticated;
create policy reward_holds_read on public.reward_holds for select to authenticated using (
  (select authz.has_agency_role('finance', 'campaign_manager')) or clipper_id = (select authz.uid())
);

-- ── 2. The formula and the engine ──────────────────────────────────────────

-- BR-5, all of it. `p_room` is what the clipper's cap in the campaign still allows this clip
-- (null: no cap); `p_mode` is the setting min_views_mode (BR-5.3).
create function internal.reward_target(p_terms jsonb, p_views bigint, p_accepted boolean, p_mode text, p_room bigint) returns bigint
language plpgsql immutable set search_path = '' as $$
declare
  v_model text := p_terms ->> 'pricing_model';
  v_min bigint := coalesce((p_terms ->> 'min_views')::bigint, 0);
  v_counting numeric := case when p_views < v_min then 0 when p_mode = 'excess' then p_views - v_min else p_views end;
  v_target bigint := 0;
begin
  if v_model in ('cpm', 'hybrid') then
    v_target := floor(v_counting * coalesce((p_terms ->> 'rate_per_1000')::bigint, 0) / 1000)::bigint;
  end if;
  if v_model in ('fixed', 'hybrid') and p_accepted then
    v_target := v_target + coalesce((p_terms ->> 'fixed_reward')::bigint, 0);
  end if;
  v_target := least(v_target, (p_terms ->> 'clip_cap')::bigint);     -- least() passes over a null
  if p_room is not null then
    v_target := least(v_target, p_room);
  end if;
  return greatest(v_target, 0);
end $$;

-- BR-5.8, for display only: no money moves by it.
create function internal.effective_cpm(p_spent bigint, p_views bigint) returns bigint
language sql immutable set search_path = '' as $$
  select case when p_views > 0 then floor(p_spent::numeric * 1000 / p_views)::bigint end
$$;

-- The figures the screens list come from the ledger, every time.
create function internal.reward_stats_refresh(p_campaign uuid, p_clipper uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_campaign is not null then
    insert into public.campaign_stats (campaign_id) values (p_campaign) on conflict (campaign_id) do nothing;
    perform 1 from public.campaign_stats s where s.campaign_id = p_campaign for update;
    update public.campaign_stats
       set reserved = internal.ledger_balance_of('campaign_reserved', null, p_campaign),
           remaining = internal.ledger_balance_of('campaign_budget', null, p_campaign),
           spent = (select coalesce(sum(r.accrued - r.reversed), 0) from public.reward_accruals r
                      join public.clips k on k.id = r.clip_id where k.campaign_id = p_campaign),
           approved_views = (select coalesce(sum(k.approved_views), 0) from public.clips k
                              where k.campaign_id = p_campaign and k.status in ('approved', 'suspended')),
           updated_at = now()
     where campaign_id = p_campaign;
  end if;
  if p_clipper is not null then
    insert into public.clipper_stats (clipper_id) values (p_clipper) on conflict (clipper_id) do nothing;
    perform 1 from public.clipper_stats s where s.clipper_id = p_clipper for update;
    update public.clipper_stats
       set pending = internal.ledger_balance_of('clipper_pending', null, null, p_clipper),
           available = internal.ledger_balance_of('clipper_available', null, null, p_clipper),
           approved_views = (select coalesce(sum(k.approved_views), 0) from public.clips k
                              where k.clipper_id = p_clipper and k.status in ('approved', 'suspended')),
           updated_at = now()
     where clipper_id = p_clipper;
  end if;
end $$;

-- One key per movement: named after the reading that caused it, else numbered. The number is
-- stable because whoever writes for a clip holds its lock.
create function internal.reward_key(p_kind text, p_clip uuid, p_snapshot uuid) returns text
language sql stable security definer set search_path = '' as $$
  select p_kind || ':' || p_clip::text || ':' || coalesce(p_snapshot::text,
           'n' || (select count(*) from public.ledger_transactions t where t.clip_id = p_clip)::text)
$$;

-- What the clipper's cap in this campaign leaves for this clip (null: no cap). The caller
-- holds the campaign, so the other clips' figures stand still.
create function internal.reward_room(p_campaign uuid, p_clipper uuid, p_clip uuid, p_cap bigint) returns bigint
language sql stable security definer set search_path = '' as $$
  select p_cap - coalesce(sum(r.reserved + r.accrued - r.reversed), 0)::bigint
    from public.reward_accruals r join public.clips k on k.id = r.clip_id
   where k.campaign_id = p_campaign and k.clipper_id = p_clipper and k.id <> p_clip
$$;

-- Restated from 0015 with a weaker row lock. Every row being written that points at the campaign
-- holds "key share" on it; under "for update" two such transactions wait for each other for ever.
-- The same lock is used wherever the engine takes the campaign.
create or replace function internal.campaign_close_submissions_if_due(p_campaign uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
  v_free bigint;
begin
  select * into v_row from public.campaigns c where c.id = p_campaign for no key update;
  if v_row.status not in ('active', 'paused') or v_row.submissions_closed_at is not null
     or v_row.close_submissions_pct is null or internal.campaign_funded_txn(p_campaign) is null then
    return false;
  end if;
  v_free := internal.ledger_balance_of('campaign_budget', null, p_campaign);
  if (v_row.rewards_budget - v_free) * 100 < v_row.close_submissions_pct * v_row.rewards_budget then
    return false;
  end if;
  update public.campaigns set submissions_closed_at = now() where id = p_campaign;
  perform internal.audit_write('campaign.submissions_closed', 'campaigns', p_campaign, null,
    jsonb_build_object('spent_or_reserved', v_row.rewards_budget - v_free, 'close_submissions_pct', v_row.close_submissions_pct));
  return true;
end $$;

-- BR §9: the client hears of 70 and 90 percent of the budget, when it is crossed.
create function internal.campaign_budget_alerts(p_campaign uuid, p_left_before bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
  v_left bigint := internal.ledger_balance_of('campaign_budget', null, p_campaign);
  v_pct int;
begin
  select * into v_row from public.campaigns c where c.id = p_campaign;
  foreach v_pct in array array[70, 90] loop
    if (v_row.rewards_budget - v_left) * 100 >= v_row.rewards_budget * v_pct
       and (v_row.rewards_budget - p_left_before) * 100 < v_row.rewards_budget * v_pct then
      perform internal.notify_brand(v_row.org_id, 'campaign.budget_' || v_pct::text,
        'استُخدم ' || v_pct::text || '٪ من ميزانية الحملة: ' || v_row.code,
        v_pct::text || '% of the campaign budget is used: ' || v_row.code, internal.campaign_link('brand', p_campaign));
    end if;
  end loop;
end $$;

-- Works out what the clip has earned and moves the difference. The caller holds the clip.
create or replace function internal.reward_recompute(p_clip uuid, p_snapshot uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_settled timestamptz;
  v_hold_days int;
  v_terms jsonb;
  v_acc public.reward_accruals;
  v_sim boolean := internal.ledger_is_simulated();
  v_budget uuid;
  v_reserved uuid;
  v_left bigint;
  v_target bigint;
  v_owed bigint;
  v_from_reserve bigint := 0;
  v_fresh bigint := 0;
  v_back bigint := 0;
  v_txn uuid;
begin
  select * into v_clip from public.clips k where k.id = p_clip;
  if v_clip.status in ('rejected', 'reversed', 'suspended') then
    return jsonb_build_object('skipped', v_clip.status);
  end if;
  v_terms := internal.reward_terms(v_clip.campaign_id, v_clip.terms_version);
  select c.settled_at, coalesce((v_terms ->> 'hold_days')::int, c.hold_days, internal.setting_int('hold_days', 3))
    into v_settled, v_hold_days
    from public.campaigns c where c.id = v_clip.campaign_id for no key update;
  if v_terms is null or v_settled is not null then
    perform internal.reward_stats_refresh(v_clip.campaign_id, v_clip.clipper_id);
    return jsonb_build_object('skipped', case when v_terms is null then 'no_terms' else 'settled' end);
  end if;

  insert into public.reward_accruals (clip_id) values (p_clip) on conflict (clip_id) do nothing;
  select * into v_acc from public.reward_accruals r where r.clip_id = p_clip for update;
  v_budget := internal.ledger_account('campaign_budget', null, v_clip.campaign_id);
  v_reserved := internal.ledger_account('campaign_reserved', null, v_clip.campaign_id);
  v_left := internal.ledger_balance_of('campaign_budget', null, v_clip.campaign_id);
  v_target := internal.reward_target(v_terms, v_clip.approved_views, true,
    coalesce(internal.setting_json('min_views_mode') #>> '{}', 'threshold'),
    internal.reward_room(v_clip.campaign_id, v_clip.clipper_id, p_clip, (v_terms ->> 'clipper_cap')::bigint));

  if v_clip.status <> 'approved' then
    -- BR-5.4: under review, the value it may come to is set aside.
    v_fresh := least(greatest(v_target - v_acc.reserved, 0), v_left);
    v_back := greatest(v_acc.reserved - v_target, 0);
    if v_fresh > 0 then
      v_txn := internal.ledger_transfer('reward_reserved', internal.reward_key('reward_reserved', p_clip, p_snapshot),
        v_budget, v_reserved, v_fresh, v_sim, authz.uid(), v_clip.campaign_id, p_clip);
    elsif v_back > 0 then
      v_txn := internal.ledger_transfer('reserve_released', internal.reward_key('reserve_released', p_clip, p_snapshot),
        v_reserved, v_budget, v_back, v_sim, authz.uid(), v_clip.campaign_id, p_clip);
    end if;
    update public.reward_accruals
       set reserved = reserved + v_fresh - v_back,
           uncovered = greatest(v_target - (reserved + v_fresh - v_back), 0),
           last_snapshot_id = coalesce(p_snapshot, last_snapshot_id), updated_at = now()
     where clip_id = p_clip;
  else
    -- What is still owed, from what was set aside first and then from the budget (BR-5.2).
    -- A target below what was counted takes nothing back (BR-4.4).
    v_owed := greatest(v_target - (v_acc.accrued - v_acc.reversed), 0);
    v_from_reserve := least(v_acc.reserved, v_owed);
    v_back := v_acc.reserved - v_from_reserve;
    if v_back > 0 then
      perform internal.ledger_transfer('reserve_released', internal.reward_key('reserve_released', p_clip, p_snapshot),
        v_reserved, v_budget, v_back, v_sim, authz.uid(), v_clip.campaign_id, p_clip);
      v_left := v_left + v_back;
    end if;
    v_fresh := least(v_owed - v_from_reserve, v_left);
    if v_from_reserve + v_fresh > 0 then
      v_txn := internal.ledger_post('reward_accrued', internal.reward_key('reward_accrued', p_clip, p_snapshot),
        (select jsonb_agg(jsonb_build_object('account_id', e.account, 'direction', e.direction, 'amount', e.amount))
           from (values (v_reserved, 'debit', v_from_reserve), (v_budget, 'debit', v_fresh),
                        (internal.ledger_account('clipper_pending', null, null, v_clip.clipper_id), 'credit', v_from_reserve + v_fresh))
                as e (account, direction, amount)
          where e.amount > 0),
        v_sim, authz.uid(), v_clip.campaign_id, p_clip);
      insert into public.reward_holds (clip_id, campaign_id, clipper_id, snapshot_id, accrual_txn_id, amount, release_at, is_simulated)
      values (p_clip, v_clip.campaign_id, v_clip.clipper_id, p_snapshot, v_txn, v_from_reserve + v_fresh,
              clock_timestamp() + make_interval(days => v_hold_days), v_sim);
    end if;
    update public.reward_accruals
       set reserved = 0, accrued = accrued + v_from_reserve + v_fresh,
           uncovered = v_owed - v_from_reserve - v_fresh,
           last_snapshot_id = coalesce(p_snapshot, last_snapshot_id), updated_at = now()
     where clip_id = p_clip;
  end if;

  if v_txn is not null then
    perform internal.campaign_close_submissions_if_due(v_clip.campaign_id);
    -- `v_left` already holds a reserve that came back in the same step.
    perform internal.campaign_budget_alerts(v_clip.campaign_id, v_left - case when v_clip.status = 'approved' then v_back else 0 end);
  end if;
  perform internal.reward_stats_refresh(v_clip.campaign_id, v_clip.clipper_id);
  return jsonb_build_object('target', v_target, 'granted', v_from_reserve + v_fresh);
end $$;

-- BR-6.4: a clip that was not accepted gives back what was set aside for it.
create function internal.reward_release_reserve(p_clip uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_amount bigint;
begin
  select * into v_clip from public.clips k where k.id = p_clip;
  perform 1 from public.campaigns c where c.id = v_clip.campaign_id for no key update;
  select r.reserved into v_amount from public.reward_accruals r where r.clip_id = p_clip for update;
  if found then
    if v_amount > 0 then
      perform internal.ledger_transfer('reserve_released', internal.reward_key('reserve_released', p_clip, null),
        internal.ledger_account('campaign_reserved', null, v_clip.campaign_id),
        internal.ledger_account('campaign_budget', null, v_clip.campaign_id),
        v_amount, internal.ledger_is_simulated(), authz.uid(), v_clip.campaign_id, p_clip);
    end if;
    update public.reward_accruals set reserved = 0, uncovered = 0, updated_at = now() where clip_id = p_clip;
  end if;
  perform internal.reward_stats_refresh(v_clip.campaign_id, v_clip.clipper_id);
end $$;

-- ── 3. What sets it off ────────────────────────────────────────────────────

create function internal.clips_reward_hook() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status = 'approved' then
    perform internal.reward_recompute(new.id);
  elsif new.status = 'rejected' then
    perform internal.reward_release_reserve(new.id);
  elsif new.status in ('suspended', 'reversed') then
    perform internal.reward_stats_refresh(new.campaign_id, new.clipper_id);
  end if;
  return null;
end $$;
create trigger clips_reward_born after insert on public.clips
  for each row execute function internal.clips_reward_hook();
create trigger clips_reward_moved after update of status on public.clips
  for each row when (old.status is distinct from new.status) execute function internal.clips_reward_hook();

-- The expiry of clips (0019), with one step more: rejecting a clip now touches its campaign's
-- reserve, so every campaign is taken before the figures, in the order everybody uses.
create or replace function internal.clips_run_due() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_ids uuid[];
  v_id uuid;
  v_clip public.clips;
  v_note text;
begin
  select array_agg(d.id) into v_ids
    from (select k.id from public.clips k
           where k.status = 'needs_changes' and k.fix_deadline <= now()
           order by k.id
             for update skip locked) d;
  if v_ids is null then
    return 0;
  end if;
  perform 1 from public.campaigns c
    where c.id in (select k.campaign_id from public.clips k where k.id = any (v_ids))
    order by c.id for no key update;
  perform 1 from public.campaign_stats s
    where s.campaign_id in (select k.campaign_id from public.clips k where k.id = any (v_ids))
    order by s.campaign_id for update;
  perform 1 from public.clipper_stats s
    where s.clipper_id in (select k.clipper_id from public.clips k where k.id = any (v_ids))
    order by s.clipper_id for update;

  select r.label_ar into v_note from public.rejection_reasons r where r.code = 'R6';
  foreach v_id in array v_ids loop
    insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note)
    values (v_id, null, 'agency', 'reject', 'R6', v_note);
    v_clip := internal.clip_transition(v_id, 'rejected');
    perform internal.audit_write('clip.expired', 'clips', v_id,
      jsonb_build_object('status', 'needs_changes'), jsonb_build_object('status', 'rejected', 'reason_code', 'R6'));
    perform internal.notify(v_clip.clipper_id, 'clip.expired',
      'انتهت مهلة تعديل مقطعك', 'The time to fix your clip ran out', '/clipper/clips/' || v_id::text);
  end loop;
  return cardinality(v_ids);
end $$;

-- ── 4. The release (BR-5.5, 6.6) ───────────────────────────────────────────

-- Why a hold whose time has come is not released, or null. BR-3.9, 7.2.
create function internal.hold_block(p_clip uuid, p_clipper uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when (select k.status from public.clips k where k.id = p_clip) <> 'approved' then 'suspended'
    when exists (select 1 from public.fraud_flags f where f.clip_id = p_clip and f.status = 'open') then 'flag'
    when exists (select 1 from public.fraud_flags f where f.clipper_id = p_clipper and f.status = 'open' and f.severity = 'high') then 'clipper_flag'
  end
$$;

-- `p_now` is there for the tests, which cannot wait three days; nothing else passes it.
create function internal.rewards_run_due(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_due record;
  v_hold public.reward_holds;
  v_txn uuid;
  v_done int := 0;
  v_clippers uuid[] := '{}';
  v_clipper uuid;
begin
  for v_due in
    select h.id, h.clip_id, h.clipper_id from public.reward_holds h
     where h.status = 'held' and h.release_at <= p_now and internal.hold_block(h.clip_id, h.clipper_id) is null
     order by h.clipper_id, h.clip_id, h.id
     limit 500
  loop
    perform 1 from public.clips k where k.id = v_due.clip_id for update skip locked;
    continue when not found;       -- somebody is at work on this clip: the next run comes back to it
    perform 1 from public.reward_accruals r where r.clip_id = v_due.clip_id for update;
    select * into v_hold from public.reward_holds h where h.id = v_due.id for update;
    continue when v_hold.status <> 'held' or internal.hold_block(v_due.clip_id, v_due.clipper_id) is not null;
    v_txn := internal.ledger_transfer('reward_released', 'reward_released:' || v_hold.id::text,
      internal.ledger_account('clipper_pending', null, null, v_hold.clipper_id),
      internal.ledger_account('clipper_available', null, null, v_hold.clipper_id),
      v_hold.amount, v_hold.is_simulated, null, v_hold.campaign_id, v_hold.clip_id);
    update public.reward_holds set status = 'released', released_at = clock_timestamp(), release_txn_id = v_txn where id = v_hold.id;
    update public.reward_accruals set released = released + v_hold.amount, updated_at = now() where clip_id = v_hold.clip_id;
    perform internal.audit_write('reward.released', 'reward_holds', v_hold.id, null,
      jsonb_build_object('clip_id', v_hold.clip_id, 'amount', v_hold.amount, 'simulated', v_hold.is_simulated));
    v_done := v_done + 1;
    if not v_hold.clipper_id = any (v_clippers) then
      v_clippers := v_clippers || v_hold.clipper_id;
    end if;
  end loop;
  foreach v_clipper in array v_clippers loop
    perform internal.reward_stats_refresh(null, v_clipper);
    perform internal.notify(v_clipper, 'reward.released', 'تحرّرت مكافأة وأصبحت متاحة للسحب',
      'A reward was released and is now available', '/clipper/earnings');
  end loop;
  return v_done;
end $$;

create function public.cmd_run_due_rewards() returns int
language sql security definer set search_path = '' as $$ select internal.rewards_run_due() $$;

do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron')
     and current_database() = coalesce(nullif(current_setting('cron.database_name', true), ''), 'postgres') then
    create extension if not exists pg_cron;
    perform cron.schedule('clipmode-rewards-due', '*/5 * * * *', 'select internal.rewards_run_due()');
  end if;
exception when others then
  raise notice 'pg_cron is not usable here (%); cmd_run_due_rewards() must be called by another scheduler', sqlerrm;
end $$;

-- ── 5. Readers ─────────────────────────────────────────────────────────────

create function public.reward_holds_list(p_show text default 'held', p_campaign uuid default null)
returns table (
  hold_id uuid, clip_id uuid, platform public.platform_t, url text, handle text, clipper_name text,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text,
  amount bigint, status text, release_at timestamptz, released_at timestamptz, created_at timestamptz, blocked text,
  views bigint, source public.snapshot_source, captured_at timestamptz, is_simulated boolean
)
language sql stable security definer set search_path = '' as $$
  select h.id, k.id, k.platform, k.url, a.handle, p.display_name, c.id, c.code, c.title_ar, c.title_en,
         h.amount, h.status, h.release_at, h.released_at, h.created_at,
         case when h.status = 'held' then internal.hold_block(k.id, h.clipper_id) end,
         s.views, s.source, s.captured_at, h.is_simulated
    from public.reward_holds h
    join public.clips k on k.id = h.clip_id
    join public.campaigns c on c.id = h.campaign_id
    join public.clipper_profiles p on p.user_id = h.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join public.view_snapshots s on s.id = h.snapshot_id
   where authz.has_agency_role('finance', 'campaign_manager')
     and case p_show when 'held' then h.status = 'held' when 'due' then h.status = 'held' and h.release_at <= now()
                     when 'released' then h.status = 'released' when 'reversed' then h.status = 'reversed'
                     when 'all' then true else false end
     and (p_campaign is null or h.campaign_id = p_campaign)
   order by case when p_show in ('held', 'due') then h.release_at end, h.created_at desc, h.id
$$;

create function public.reward_totals(p_campaign uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when authz.has_agency_role('finance', 'campaign_manager') then (
    select jsonb_build_object(
             'reserved', coalesce(sum(r.reserved), 0), 'held', coalesce(sum(r.accrued - r.released - r.reversed), 0),
             'released', coalesce(sum(r.released), 0), 'reversed', coalesce(sum(r.reversed), 0),
             'uncovered', coalesce(sum(r.uncovered), 0), 'is_simulated', internal.ledger_is_simulated())
      from public.reward_accruals r join public.clips k on k.id = r.clip_id
     where p_campaign is null or k.campaign_id = p_campaign) end
$$;

-- Who may call what: the whole list ends 0022, the last migration of this module.
