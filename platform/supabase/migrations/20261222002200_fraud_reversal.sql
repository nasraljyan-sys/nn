-- Clip Mode · 0022 · Flags, stopping a clip, and taking a reward back (BUSINESS-RULES §7, §3.9, §5.6).
--
-- A flag is a question, not a verdict. It holds back the release of the clip's reward and
-- nothing else. The steps are: flag → suspend the clip → decide each flag → reinstate the
-- clip, or reverse its reward on a confirmed flag. The person who raised a flag by hand
-- cannot be the one who confirms it or reverses on it (BR-1.2).
--
-- Signals are the agency's own: neither the clipper nor the client reads one, and the note of
-- a suspension is not shown to the clipper either (0019, clip_detail).
--
--   1. what is kept; 2. signals; 3. the commands; 4. settling waits for all of it;
--   5. the readers; 6. who may call what.
-- Lock order: 0020.

-- ── 1. What is kept ────────────────────────────────────────────────────────

create unique index fraud_flags_one_open on public.fraud_flags (clip_id, signal) where status = 'open' and clip_id is not null;

create table public.reward_reversals (
  id               uuid primary key default gen_random_uuid(),
  clip_id          uuid not null references public.clips (id) on delete restrict,
  campaign_id      uuid not null references public.campaigns (id) on delete restrict,
  clipper_id       uuid not null references public.clipper_profiles (user_id) on delete restrict,
  flag_id          uuid not null unique references public.fraud_flags (id) on delete restrict,
  idempotency_key  text not null unique check (length(idempotency_key) between 8 and 120),
  reason_code      text not null references public.rejection_reasons (code),
  note             text not null check (length(btrim(note)) >= 3),
  from_pending     bigint not null check (from_pending >= 0),
  from_available   bigint not null check (from_available >= 0),
  -- Released once and no longer in the clipper's balance. 0 until money can leave (Module 9).
  shortfall        bigint not null check (shortfall >= 0),
  txn_id           uuid references public.ledger_transactions (id) on delete restrict,
  -- On a settled campaign the amount goes on to the client's refundable balance.
  swept_txn_id     uuid references public.ledger_transactions (id) on delete restrict,
  reversed_by      uuid not null references public.profiles (id),
  is_simulated     boolean not null,
  at               timestamptz not null default clock_timestamp()
);
create index reward_reversals_clip on public.reward_reversals (clip_id);
create trigger reward_reversals_immutable before update or delete on public.reward_reversals
  for each row execute function internal.forbid_mutation();
create trigger reward_reversals_no_truncate before truncate on public.reward_reversals
  for each statement execute function internal.forbid_mutation();
alter table public.reward_reversals enable row level security;
revoke all on public.reward_reversals from anon, authenticated;
grant select on public.reward_reversals to authenticated;
create policy reward_reversals_read on public.reward_reversals for select to authenticated using (
  (select authz.has_agency_role('finance', 'campaign_manager'))
);
alter table public.reward_holds add constraint reward_holds_reversal_fk foreign key (reversal_id) references public.reward_reversals (id) on delete restrict;

-- ── 2. Signals (BR-7.1) ────────────────────────────────────────────────────

-- One open flag per clip and signal: a second one is the first one again.
create function internal.fraud_flag_open(
  p_clip uuid, p_signal text, p_severity public.flag_severity, p_details jsonb, p_raised_by uuid
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.fraud_flags (clip_id, clipper_id, signal, severity, details, raised_by, created_at)
  select k.id, k.clipper_id, p_signal, p_severity, p_details, p_raised_by, clock_timestamp() from public.clips k where k.id = p_clip
  on conflict (clip_id, signal) where status = 'open' and clip_id is not null do nothing
  returning id into v_id;
  if v_id is null then
    select f.id into v_id from public.fraud_flags f where f.clip_id = p_clip and f.signal = p_signal and f.status = 'open';
    return v_id;
  end if;
  perform internal.audit_write('fraud.flag_raised', 'fraud_flags', v_id, null,
    jsonb_build_object('clip_id', p_clip, 'signal', p_signal, 'severity', p_severity, 'details', p_details, 'by_system', p_raised_by is null));
  perform internal.notify_agency(array['campaign_manager']::public.member_role[], 'fraud.flag_opened',
    'بلاغ جديد على مقطع', 'A new flag on a clip', '/admin/flags/' || p_clip::text);
  return v_id;
end $$;

-- BR-7.4: a signal opens a flag and decides nothing. The jump has no threshold of its own
-- until the agency sets one (fraud_thresholds.view_jump_pct).
create or replace function internal.reading_signals(p_clip uuid, p_snapshot uuid, p_previous bigint, p_views bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_pct jsonb := internal.setting_json('fraud_thresholds') -> 'view_jump_pct';
  v_details jsonb := jsonb_build_object('previous_views', p_previous, 'views', p_views, 'snapshot_id', p_snapshot);
begin
  if p_views < p_previous then
    perform internal.fraud_flag_open(p_clip, 'views_dropped', 'low', v_details, null);
  elsif jsonb_typeof(v_pct) = 'number' and (v_pct #>> '{}')::numeric > 0 and p_previous > 0
        and p_views::numeric * 100 > p_previous * (100 + (v_pct #>> '{}')::numeric) then
    perform internal.fraud_flag_open(p_clip, 'views_jump', 'medium', v_details, null);
  end if;
end $$;

-- BR-6.20 asks this before a withdrawal is paid (Module 9).
create function internal.clipper_flag_open(p_clipper uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fraud_flags f where f.clipper_id = p_clipper and f.status = 'open')
$$;

-- ── 3. Commands ────────────────────────────────────────────────────────────

-- The explanation every step here must carry.
create function internal.required_note(p_note text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v_note text := internal.clean_text(p_note, 1000);
begin
  if v_note is null or length(v_note) < 3 then
    perform internal.fail('REASON_REQUIRED');
  end if;
  return v_note;
end $$;

create function public.cmd_fraud_flag_raise(p_clip uuid, p_signal text, p_severity public.flag_severity, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clip_status;
  v_note text;
  v_open uuid;
begin
  perform internal.require_agency_role('campaign_manager', 'reviewer', 'finance', 'community');
  select k.status into v_status from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_signal is null or p_signal not in ('views_dropped', 'views_jump', 'engagement_ratio', 'shared_account', 'duplicate_link', 'clip_removed', 'other') then
    perform internal.fail('VALIDATION_FAILED', 'signal');
  end if;
  if p_severity is null then
    perform internal.fail('VALIDATION_FAILED', 'severity');
  end if;
  v_note := internal.required_note(p_note);
  if v_status in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE');
  end if;
  select f.id into v_open from public.fraud_flags f where f.clip_id = p_clip and f.signal = p_signal and f.status = 'open';
  if found then
    -- Already asked. What this person noticed is written down all the same.
    perform internal.audit_write('fraud.flag_repeated', 'fraud_flags', v_open, null,
      jsonb_build_object('clip_id', p_clip, 'severity', p_severity, 'note', v_note));
    return jsonb_build_object('flag_id', v_open);
  end if;
  return jsonb_build_object('flag_id', internal.fraud_flag_open(p_clip, p_signal, p_severity, jsonb_build_object('note', v_note), authz.uid()));
end $$;

create function public.cmd_fraud_flag_escalate(p_flag uuid, p_severity public.flag_severity, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_flag public.fraud_flags;
  v_note text;
begin
  perform internal.require_agency_role('campaign_manager');
  perform 1 from public.clips k where k.id = (select f.clip_id from public.fraud_flags f where f.id = p_flag) for update;
  select * into v_flag from public.fraud_flags f where f.id = p_flag for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_flag.status <> 'open' then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_severity is null or p_severity = v_flag.severity then
    perform internal.fail('VALIDATION_FAILED', 'severity');
  end if;
  v_note := internal.required_note(p_note);
  update public.fraud_flags set severity = p_severity where id = p_flag;
  perform internal.audit_write('fraud.flag_escalated', 'fraud_flags', p_flag,
    jsonb_build_object('severity', v_flag.severity), jsonb_build_object('severity', p_severity, 'note', v_note));
end $$;

-- Confirming needs the clip stopped first, and another person than the one who raised it.
create function public.cmd_fraud_flag_resolve(p_flag uuid, p_outcome text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clip_status;
  v_flag public.fraud_flags;
  v_note text;
  v_same boolean;
begin
  perform internal.require_agency_role('campaign_manager');
  select k.status into v_clip from public.clips k
   where k.id = (select f.clip_id from public.fraud_flags f where f.id = p_flag) for update;
  select * into v_flag from public.fraud_flags f where f.id = p_flag for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_outcome is null or p_outcome not in ('cleared', 'confirmed') then
    perform internal.fail('VALIDATION_FAILED', 'outcome');
  end if;
  if v_flag.status <> 'open' then
    perform internal.fail('INVALID_STATE');
  end if;
  v_note := internal.required_note(p_note);
  v_same := v_flag.raised_by is not distinct from authz.uid();
  if p_outcome = 'confirmed' then
    if v_clip is distinct from 'suspended' then
      perform internal.fail('INVALID_STATE', 'not_suspended');
    end if;
    if v_same and internal.dual_control_on() then
      perform internal.fail('DUAL_CONTROL_REQUIRED');
    end if;
  end if;
  update public.fraud_flags
     set status = p_outcome::public.flag_status, resolved_by = authz.uid(), resolved_at = clock_timestamp(), resolution_note = v_note
   where id = p_flag;
  perform internal.audit_write('fraud.flag_' || p_outcome, 'fraud_flags', p_flag, jsonb_build_object('status', 'open'),
    jsonb_build_object('status', p_outcome, 'note', v_note, 'same_person', v_same));
end $$;

-- BR-3.9, 7.3: counting and release stop. The clipper is told that, and not why.
create function public.cmd_clip_suspend(p_clip uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_note text;
begin
  perform internal.require_agency_role('campaign_manager');
  select * into v_clip from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  v_note := internal.required_note(p_note);
  if v_clip.status <> 'approved' then
    perform internal.fail('INVALID_STATE');
  end if;
  if not exists (select 1 from public.fraud_flags f where f.clip_id = p_clip and f.status = 'open') then
    perform internal.fail('FLAG_REQUIRED');
  end if;
  insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, note, at)
  values (p_clip, authz.uid(), 'agency', 'suspend', v_note, clock_timestamp());
  perform internal.clip_transition(p_clip, 'suspended');
  perform internal.audit_write('clip.suspended', 'clips', p_clip, jsonb_build_object('status', 'approved'),
    jsonb_build_object('status', 'suspended', 'note', v_note));
  perform internal.notify(v_clip.clipper_id, 'clip.suspended', 'أُوقف مقطعك مؤقتاً للتحقق', 'Your clip is on hold for a check',
    '/clipper/clips/' || p_clip::text);
end $$;

create function public.cmd_clip_reinstate(p_clip uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_note text;
begin
  perform internal.require_agency_role('campaign_manager');
  select * into v_clip from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  v_note := internal.required_note(p_note);
  if v_clip.status <> 'suspended' then
    perform internal.fail('INVALID_STATE');
  end if;
  if exists (select 1 from public.fraud_flags f where f.clip_id = p_clip and f.status = 'open') then
    perform internal.fail('FLAGS_OPEN');
  end if;
  insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, note, at)
  values (p_clip, authz.uid(), 'agency', 'reinstate', v_note, clock_timestamp());
  -- The clip was accepted when it was accepted, not today.
  perform internal.clip_transition(p_clip, 'approved');
  update public.clips set decided_at = v_clip.decided_at where id = p_clip;
  perform internal.audit_write('clip.reinstated', 'clips', p_clip, jsonb_build_object('status', 'suspended'),
    jsonb_build_object('status', 'approved', 'note', v_note));
  perform internal.notify(v_clip.clipper_id, 'clip.reinstated', 'أُعيد مقطعك إلى مقبول', 'Your clip is accepted again',
    '/clipper/clips/' || p_clip::text);
end $$;

-- BR-5.6, 6.7: everything the clip earned goes back, by one opposite entry with its reason
-- and its person. The original entries stay as they are. A repeat with the same key answers
-- the same and moves nothing.
create function internal.reversal_reply(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('reversal_id', r.id, 'clip_id', r.clip_id, 'from_pending', r.from_pending, 'from_available', r.from_available,
           'shortfall', r.shortfall, 'returned', r.from_pending + r.from_available, 'is_simulated', r.is_simulated)
    from public.reward_reversals r where r.id = p_id
$$;

create function public.cmd_clip_reverse(p_flag uuid, p_reason_code text, p_note text, p_idempotency_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_known public.reward_reversals;
  v_flag public.fraud_flags;
  v_clip public.clips;
  v_campaign public.campaigns;
  v_note text;
  v_code text;
  v_pending bigint;
  v_released bigint;
  v_available bigint;
  v_returned bigint;
  v_sim boolean := internal.ledger_is_simulated();
  v_budget uuid;
  v_txn uuid;
  v_swept uuid;
  v_id uuid := gen_random_uuid();
begin
  perform internal.require_agency_role('campaign_manager');
  if p_idempotency_key is null or length(p_idempotency_key) not between 8 and 120 then
    perform internal.fail('VALIDATION_FAILED', 'idempotency_key');
  end if;
  select k.* into v_clip from public.clips k
   where k.id = (select f.clip_id from public.fraud_flags f where f.id = p_flag) for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  -- Looked up with the clip held, so that twenty equal requests see the first one's result.
  select * into v_known from public.reward_reversals r where r.idempotency_key = p_idempotency_key;
  if found then
    if v_known.flag_id <> p_flag then
      perform internal.fail('IDEMPOTENCY_KEY_REUSED');
    end if;
    return internal.reversal_reply(v_known.id);
  end if;
  select * into v_campaign from public.campaigns c where c.id = v_clip.campaign_id for no key update;
  select * into v_flag from public.fraud_flags f where f.id = p_flag for update;
  if coalesce(btrim(p_reason_code), '') = '' then
    perform internal.fail('REASON_REQUIRED');
  end if;
  v_note := internal.required_note(p_note);
  v_code := internal.clip_reason_for(p_reason_code, '{fraud}'::public.reason_kind[]);
  if v_flag.status <> 'confirmed' or exists (select 1 from public.reward_reversals r where r.flag_id = p_flag) then
    perform internal.fail('INVALID_STATE', 'flag');
  end if;
  if v_clip.status <> 'suspended' then
    perform internal.fail('INVALID_STATE');
  end if;
  if exists (select 1 from public.fraud_flags f where f.clip_id = v_clip.id and f.status = 'open') then
    perform internal.fail('FLAGS_OPEN');
  end if;
  if v_flag.raised_by is not distinct from authz.uid() and internal.dual_control_on() then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;

  insert into public.reward_accruals (clip_id) values (v_clip.id) on conflict (clip_id) do nothing;
  perform 1 from public.reward_accruals r where r.clip_id = v_clip.id for update;
  perform 1 from public.reward_holds h where h.clip_id = v_clip.id order by h.id for update;
  select coalesce(sum(h.amount) filter (where h.status = 'held'), 0), coalesce(sum(h.amount) filter (where h.status = 'released'), 0)
    into v_pending, v_released
    from public.reward_holds h where h.clip_id = v_clip.id;
  -- The balances are locked before one is read, in the order the ledger itself takes them:
  -- a release of another clip of this clipper may be under way.
  perform 1 from public.ledger_balances b
    where b.account_id in (internal.ledger_account('clipper_pending', null, null, v_clip.clipper_id),
                           internal.ledger_account('clipper_available', null, null, v_clip.clipper_id),
                           internal.ledger_account('campaign_budget', null, v_clip.campaign_id))
    order by b.account_id for update;
  v_available := least(v_released, internal.ledger_balance_of('clipper_available', null, null, v_clip.clipper_id));
  v_returned := v_pending + v_available;
  if v_returned > 0 then
    v_budget := internal.ledger_account('campaign_budget', null, v_clip.campaign_id);
    v_txn := internal.ledger_post('reward_reversed', 'reward_reversed:' || v_clip.id::text || ':' || p_idempotency_key,
      (select jsonb_agg(jsonb_build_object('account_id', e.account, 'direction', e.direction, 'amount', e.amount))
         from (values (internal.ledger_account('clipper_pending', null, null, v_clip.clipper_id), 'debit', v_pending),
                      (internal.ledger_account('clipper_available', null, null, v_clip.clipper_id), 'debit', v_available),
                      (v_budget, 'credit', v_returned)) as e (account, direction, amount)
        where e.amount > 0),
      v_sim, authz.uid(), v_clip.campaign_id, v_clip.id, null, null, v_code || ': ' || v_note);
    if v_campaign.settled_at is not null then
      v_swept := internal.ledger_transfer('campaign_settled', 'campaign_settled:' || v_clip.campaign_id::text || ':reversal:' || v_id::text,
        v_budget, internal.ledger_account('client_refundable', v_campaign.org_id),
        v_returned, v_sim, authz.uid(), v_clip.campaign_id, v_clip.id, null, null, 'reward reversed after settlement');
    end if;
  end if;
  insert into public.reward_reversals (id, clip_id, campaign_id, clipper_id, flag_id, idempotency_key, reason_code, note,
                                       from_pending, from_available, shortfall, txn_id, swept_txn_id, reversed_by, is_simulated)
  values (v_id, v_clip.id, v_clip.campaign_id, v_clip.clipper_id, p_flag, p_idempotency_key, v_code, v_note,
          v_pending, v_available, v_released - v_available, v_txn, v_swept, authz.uid(), v_sim);
  update public.reward_holds set status = 'reversed', reversal_id = v_id where clip_id = v_clip.id and status <> 'reversed';
  update public.reward_accruals
     set reversed = reversed + v_returned, released = released - v_available, uncovered = 0, updated_at = now()
   where clip_id = v_clip.id;
  -- A decision row like any other, so that the clipper reads the reason where they read decisions.
  insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note, at)
  values (v_clip.id, authz.uid(), 'agency', 'reject', v_code, v_note, clock_timestamp());
  perform internal.clip_transition(v_clip.id, 'reversed');
  perform internal.audit_write('clip.reversed', 'clips', v_clip.id, jsonb_build_object('status', 'suspended'),
    jsonb_build_object('status', 'reversed', 'flag_id', p_flag, 'reason_code', v_code, 'from_pending', v_pending,
      'from_available', v_available, 'shortfall', v_released - v_available, 'simulated', v_sim,
      'same_person', v_flag.raised_by is not distinct from authz.uid()));
  perform internal.notify(v_clip.clipper_id, 'clip.reversed', 'عُكست مكافأة مقطعك', 'Your clip''s reward was reversed',
    '/clipper/clips/' || v_clip.id::text);
  if v_released > v_available then
    perform internal.notify_agency(array['finance']::public.member_role[], 'reward.reversal_shortfall',
      'مكافأة معكوسة لم يكفِ رصيد الكليبر لاستردادها كاملة', 'A reversed reward exceeded the clipper''s balance', '/admin/rewards');
  end if;
  return internal.reversal_reply(v_id);
end $$;

-- ── 4. Settling waits for readings and stopped clips too ───────────────────

create or replace function public.cmd_campaign_settle(p_campaign uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
  v_blockers text[] := '{}';
  v_left bigint;
  v_txn uuid;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if not authz.is_agency() then
    perform internal.fail('NOT_FOUND');
  end if;
  if not authz.has_agency_role('finance') then
    perform internal.fail('FORBIDDEN');
  end if;
  select * into v_row from public.campaigns c where c.id = p_campaign for no key update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if not (v_row.status = 'completed'
          or (v_row.status = 'cancelled' and v_row.settled_at is null and internal.campaign_funded_txn(p_campaign) is not null)) then
    perform internal.fail('INVALID_STATE');
  end if;

  if exists (select 1 from public.clips k where k.campaign_id = p_campaign and k.status in ('submitted', 'in_review', 'needs_changes')) then
    v_blockers := array_append(v_blockers, 'clips_in_review');
  end if;
  if exists (select 1 from public.appeals a join public.clips k on k.id = a.clip_id
              where k.campaign_id = p_campaign and a.status = 'open') then
    v_blockers := array_append(v_blockers, 'open_appeals');
  end if;
  if exists (select 1 from public.view_snapshots s join public.clips k on k.id = s.clip_id
              where k.campaign_id = p_campaign and k.status not in ('rejected', 'reversed') and s.status = 'recorded') then
    v_blockers := array_append(v_blockers, 'readings_waiting');
  end if;
  if exists (select 1 from public.clips k where k.campaign_id = p_campaign and k.status = 'suspended') then
    v_blockers := array_append(v_blockers, 'suspended_clips');
  end if;
  if internal.ledger_balance_of('campaign_reserved', null, p_campaign) > 0 then
    v_blockers := array_append(v_blockers, 'reserved_balance');
  end if;
  if exists (select 1 from public.clips k
              where k.campaign_id = p_campaign and k.status = 'approved'
                and internal.clip_window_end(k.id) > now()) then   -- each by the terms it was submitted under
    v_blockers := array_append(v_blockers, 'earning_window');
  end if;
  if cardinality(v_blockers) > 0 then
    perform internal.fail('SETTLE_BLOCKED', array_to_string(v_blockers, ','));
  end if;

  v_left := internal.ledger_balance_of('campaign_budget', null, p_campaign);
  if v_left > 0 then
    v_txn := internal.ledger_transfer('campaign_settled', 'campaign_settled:' || p_campaign::text,
      internal.ledger_account('campaign_budget', null, p_campaign),
      internal.ledger_account('client_refundable', v_row.org_id),
      v_left, internal.ledger_is_simulated(), authz.uid(), p_campaign, null, null, null, 'unspent rewards budget');
  end if;
  if v_row.status = 'completed' then
    perform internal.campaign_transition(p_campaign, 'settled');
  else
    perform internal.audit_write('campaign.settled', 'campaigns', p_campaign, null, jsonb_build_object('status', 'cancelled'));
  end if;
  update public.campaign_stats set remaining = 0, updated_at = now() where campaign_id = p_campaign;
  update public.campaigns set settled_at = now() where id = p_campaign;
  perform internal.notify_brand(v_row.org_id, 'campaign.settled',
    'سُوّيت الحملة مالياً: ' || v_row.code, 'Campaign settled: ' || v_row.code, internal.campaign_link('brand', p_campaign));
  return jsonb_build_object('returned_to_client', v_left, 'txn_id', v_txn);
end $$;

-- ── 5. Readers ─────────────────────────────────────────────────────────────

create function public.fraud_flags_queue(p_show text default 'open', p_campaign uuid default null)
returns table (
  flag_id uuid, signal text, severity public.flag_severity, status public.flag_status, created_at timestamptz,
  raised_by_name text, raised_by_me boolean, clip_id uuid, clip_status public.clip_status, platform public.platform_t, url text,
  handle text, clipper_name text, campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text,
  at_stake bigint, is_simulated boolean, resolved_at timestamptz, resolved_by_name text, resolution_note text, details jsonb
)
language sql stable security definer set search_path = '' as $$
  select f.id, f.signal, f.severity, f.status, f.created_at, w.full_name, coalesce(f.raised_by = authz.uid(), false),
         k.id, k.status, k.platform, k.url, a.handle, p.display_name, c.id, c.code, c.title_ar, c.title_en,
         coalesce(r.accrued - r.reversed, 0), internal.ledger_is_simulated(), f.resolved_at, d.full_name, f.resolution_note, f.details
    from public.fraud_flags f
    join public.clips k on k.id = f.clip_id
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = k.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join public.reward_accruals r on r.clip_id = k.id
    left join public.profiles w on w.id = f.raised_by
    left join public.profiles d on d.id = f.resolved_by
   where authz.has_agency_role('reviewer', 'campaign_manager')
     and case p_show when 'open' then f.status = 'open' when 'cleared' then f.status = 'cleared'
                     when 'confirmed' then f.status = 'confirmed' when 'all' then true else false end
     and (p_campaign is null or k.campaign_id = p_campaign)
   order by case when p_show = 'open' then f.severity end desc nulls last, case when p_show = 'open' then f.created_at end,
            f.created_at desc, f.id
$$;

-- Everything about one clip's views and reward, for the people who decide on them.
create function public.clip_reward_detail(p_clip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_campaign public.campaigns;
  v_terms jsonb;
  v_mode text := coalesce(internal.setting_json('min_views_mode') #>> '{}', 'threshold');
  v_room bigint;
  v_end timestamptz;
  v_acc public.reward_accruals;
begin
  if authz.uid() is null or not authz.has_agency_role('reviewer', 'campaign_manager') then
    return null;
  end if;
  select * into v_clip from public.clips k where k.id = p_clip;
  if not found then
    return null;
  end if;
  select * into v_campaign from public.campaigns c where c.id = v_clip.campaign_id;
  select * into v_acc from public.reward_accruals r where r.clip_id = p_clip;
  v_terms := internal.reward_terms(v_clip.campaign_id, v_clip.terms_version);
  v_room := internal.reward_room(v_clip.campaign_id, v_clip.clipper_id, p_clip, (v_terms ->> 'clipper_cap')::bigint);
  v_end := internal.clip_window_end(p_clip);
  return jsonb_build_object(
    'clip', jsonb_build_object('id', v_clip.id, 'status', v_clip.status, 'platform', v_clip.platform, 'url', v_clip.url,
      'submitted_at', v_clip.submitted_at, 'decided_at', v_clip.decided_at, 'terms_version', v_clip.terms_version,
      'window_ends_at', v_end, 'window_open', v_end > now() and v_campaign.settled_at is null),
    'campaign', jsonb_build_object('id', v_campaign.id, 'code', v_campaign.code, 'title_ar', v_campaign.title_ar,
      'title_en', v_campaign.title_en, 'status', v_campaign.status, 'settled_at', v_campaign.settled_at),
    'clipper', (select jsonb_build_object('id', p.user_id, 'display_name', p.display_name, 'status', p.status)
                  from public.clipper_profiles p where p.user_id = v_clip.clipper_id),
    'account', (select jsonb_build_object('handle', a.handle, 'profile_url', internal.social_profile_url(a.platform, a.handle))
                  from public.social_accounts a where a.id = v_clip.social_account_id),
    'terms', case when v_terms is not null then jsonb_build_object('pricing_model', v_terms -> 'pricing_model',
      'rate_per_1000', v_terms -> 'rate_per_1000', 'fixed_reward', v_terms -> 'fixed_reward', 'min_views', v_terms -> 'min_views',
      'min_views_mode', v_mode, 'clip_cap', v_terms -> 'clip_cap', 'clipper_cap', v_terms -> 'clipper_cap',
      'hold_days', v_terms -> 'hold_days', 'earning_window_days', v_terms -> 'earning_window_days') end,
    'approved_views', v_clip.approved_views,
    'reward', jsonb_build_object(
      'target', case when v_terms is not null and v_clip.status not in ('rejected', 'reversed')
                     then internal.reward_target(v_terms, v_clip.approved_views, true, v_mode, v_room) end,
      'reserved', coalesce(v_acc.reserved, 0), 'held', coalesce(v_acc.accrued - v_acc.released - v_acc.reversed, 0),
      'released', coalesce(v_acc.released, 0), 'reversed', coalesce(v_acc.reversed, 0), 'uncovered', coalesce(v_acc.uncovered, 0),
      'clipper_room', v_room, 'budget_left', internal.ledger_balance_of('campaign_budget', null, v_clip.campaign_id),
      'is_simulated', internal.ledger_is_simulated()),
    'readings', coalesce((
      select jsonb_agg(jsonb_build_object('snapshot_id', s.id, 'views', s.views, 'source', s.source, 'status', s.status,
               'counted', s.counted, 'captured_at', s.captured_at, 'recorded_at', s.created_at, 'recorded_by_name', w.full_name,
               'recorded_by_me', coalesce(s.recorded_by = authz.uid(), false), 'in_window', s.captured_at <= v_end,
               'can_decide', s.status = 'recorded' and authz.has_agency_role('reviewer')
                             and (s.recorded_by is distinct from authz.uid() or not internal.dual_control_on()),
               'proof', case when f.id is not null then jsonb_build_object('file_id', f.id, 'mime', f.mime, 'size_bytes', f.size_bytes) end,
               'decided_at', s.approved_at, 'decided_by_name', d.full_name, 'note', s.note) order by s.created_at desc, s.id)
        from public.view_snapshots s
        left join public.files f on f.id = s.evidence_file_id
        left join public.profiles w on w.id = s.recorded_by
        left join public.profiles d on d.id = s.approved_by
       where s.clip_id = p_clip), '[]'::jsonb),
    'holds', coalesce((
      select jsonb_agg(jsonb_build_object('hold_id', h.id, 'amount', h.amount, 'status', h.status, 'release_at', h.release_at,
               'released_at', h.released_at, 'views', s.views, 'captured_at', s.captured_at,
               'blocked', case when h.status = 'held' then internal.hold_block(h.clip_id, h.clipper_id) end) order by h.created_at desc, h.id)
        from public.reward_holds h left join public.view_snapshots s on s.id = h.snapshot_id
       where h.clip_id = p_clip), '[]'::jsonb),
    'flags', coalesce((
      select jsonb_agg(jsonb_build_object('flag_id', f.id, 'signal', f.signal, 'severity', f.severity, 'status', f.status,
               'created_at', f.created_at, 'raised_by_name', w.full_name, 'raised_by_me', coalesce(f.raised_by = authz.uid(), false),
               'details', f.details, 'resolved_at', f.resolved_at, 'resolved_by_name', d.full_name, 'resolution_note', f.resolution_note,
               'reversal_id', (select r.id from public.reward_reversals r where r.flag_id = f.id)) order by f.created_at desc, f.id)
        from public.fraud_flags f
        left join public.profiles w on w.id = f.raised_by
        left join public.profiles d on d.id = f.resolved_by
       where f.clip_id = p_clip), '[]'::jsonb),
    'can', jsonb_build_object('record', authz.has_agency_role('reviewer'), 'raise', true,
      'manage', authz.has_agency_role('campaign_manager'), 'dual_control', internal.dual_control_on()));
end $$;

-- ── 6. Who may call what ───────────────────────────────────────────────────
-- The whole list, restated: a migration that adds or replaces a function ends with it.
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
revoke all on all functions in schema authz    from public, anon;

grant execute on function
  authz.clipper_active_in_campaign(uuid), authz.clipper_file(uuid), authz.can_upload_asset(text), authz.can_upload_proof(text)
to authenticated, service_role;

grant execute on function
  public.session_context(),
  public.cmd_complete_signup(text, text, text, text),
  public.cmd_update_profile(text, text, text),
  public.cmd_invite_member(uuid, text, public.member_role[], jsonb),
  public.cmd_revoke_invite(uuid),
  public.cmd_accept_invite(text, text),
  public.cmd_update_member(uuid, public.member_role[], jsonb),
  public.cmd_remove_member(uuid),
  public.team_members(uuid),
  public.cmd_update_inquiry(uuid, text, text),
  public.cmd_submit_clipper_application(text, text, text, text, jsonb, text[], boolean, boolean),
  public.clipper_application_options(),
  -- campaign content
  public.upload_rules(),
  public.cmd_campaign_prepare_upload(uuid, text, bigint),
  public.cmd_campaign_add_asset(uuid, text, public.asset_kind, text),
  public.cmd_campaign_add_link(uuid, text, public.asset_kind, text),
  public.cmd_campaign_remove_asset(uuid),
  public.cmd_campaign_set_asset_visibility(uuid, boolean),
  public.cmd_file_open(uuid),
  public.campaign_content(uuid),
  -- campaign lifecycle
  public.cmd_campaign_create_draft(uuid, text, text, text, text, text, public.platform_t[], bigint),
  public.cmd_campaign_update_draft(uuid, text, text, text, text, text, public.platform_t[], bigint),
  public.cmd_campaign_submit(uuid),
  public.cmd_campaign_return(uuid, text),
  public.cmd_campaign_set_terms(uuid, jsonb),
  public.cmd_campaign_publish_terms(uuid, text, text, jsonb, text, jsonb),
  public.cmd_campaign_approve(uuid),
  public.cmd_campaign_activate(uuid),
  public.cmd_campaign_pause(uuid, text),
  public.cmd_campaign_resume(uuid),
  public.cmd_campaign_request_pause(uuid, text),
  public.cmd_campaign_dismiss_pause_request(uuid),
  public.cmd_campaign_complete(uuid),
  public.cmd_campaign_cancel(uuid, text),
  public.cmd_campaign_settle(uuid),
  public.cmd_campaign_join(uuid, int),
  public.cmd_campaign_leave(uuid),
  public.cmd_campaign_remove_participant(uuid, uuid, text),
  public.campaign_timeline(uuid),
  public.campaign_participants_list(uuid),
  -- clients, clippers, funding
  public.cmd_client_create(text, text, text, text, text),
  public.cmd_client_update(uuid, text, text, text, text, text),
  public.cmd_client_set_status(uuid, public.org_status, text),
  public.cmd_clipper_decide_application(uuid, text, text),
  public.cmd_clipper_suspend(uuid, text),
  public.cmd_clipper_reinstate(uuid),
  public.clipper_applications_list(public.application_status),
  public.campaign_funding(uuid),
  public.cmd_funding_record(uuid, bigint, public.funding_method, text, text),
  public.cmd_funding_confirm(uuid),
  -- clips and social accounts
  public.cmd_clip_submit(uuid, uuid, text),
  public.cmd_clip_resubmit(uuid, text),
  public.cmd_clip_start_review(uuid),
  public.cmd_clip_review(uuid, public.review_decision, text, text),
  public.cmd_clip_client_review(uuid, public.review_decision, text, text),
  public.cmd_rejection_reason_save(text, public.reason_kind, text, text, boolean, int),
  public.cmd_social_account_add(public.platform_t, text, text),
  public.cmd_social_account_request_check(uuid),
  public.cmd_social_account_verify(uuid, boolean, text),
  public.cmd_social_account_remove(uuid),
  public.my_social_accounts(),
  public.social_accounts_queue(),
  public.clip_review_queue(text, uuid, public.platform_t),
  public.clip_detail(uuid),
  public.clipper_clips(text, uuid),
  public.brand_clips(uuid, text, uuid),
  public.clip_counts(text, uuid, uuid),
  -- views, rewards, flags
  public.cmd_view_proof_prepare(uuid, text, bigint),
  public.cmd_view_reading_record(uuid, bigint, text, text),
  public.cmd_view_reading_approve(uuid, text),
  public.cmd_view_reading_reject(uuid, text),
  public.view_readings_queue(text, uuid),
  public.clips_due_reading(uuid),
  public.view_reading_counts(),
  public.reward_holds_list(text, uuid),
  public.reward_totals(uuid),
  public.cmd_fraud_flag_raise(uuid, text, public.flag_severity, text),
  public.cmd_fraud_flag_escalate(uuid, public.flag_severity, text),
  public.cmd_fraud_flag_resolve(uuid, text, text),
  public.cmd_clip_suspend(uuid, text),
  public.cmd_clip_reinstate(uuid, text),
  public.cmd_clip_reverse(uuid, text, text, text),
  public.fraud_flags_queue(text, uuid),
  public.clip_reward_detail(uuid)
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text),
  public.cmd_file_attest(text, text, text, bigint),
  public.cmd_file_release(text, text),
  public.upload_orphans(interval),
  public.cmd_run_due_campaigns(),
  public.cmd_run_due_clips(),
  public.cmd_run_due_rewards()
to service_role;

