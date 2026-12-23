-- Clip Mode · 0026 · Payout methods, withdrawals, and a ledger that never mixes modes (BR-6.6 to 6.10, 6.18 to 6.21).
-- «Paid» records that finance made the transfer outside the system, with its reference
-- (BR-6.21). Nothing here moves money (D7).
--
-- Lock order: the clipper's profile → the withdrawal → ledger balances → clipper_stats.
-- It never takes a clip or a campaign, so it cannot cross the order of 0020.

-- ── 1. One ledger, one mode ────────────────────────────────────────────────
-- G6, the other way round: a live ledger refuses simulated entries, and a ledger that holds
-- any can never be switched to live. Going live starts from an empty one.
create or replace function internal.ledger_transactions_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_mode text;
begin
  new.created_at := now();   -- transaction start time; used by G5
  select value #>> '{}' into v_mode from public.settings where key = 'ledger_mode';
  if coalesce(v_mode, 'simulated') <> 'live' and not new.is_simulated then
    raise exception 'LIVE_LEDGER_DISABLED'
      using detail = 'the ledger accepts simulated transactions only until settings.ledger_mode is ''live''';
  end if;
  if v_mode = 'live' and new.is_simulated then
    raise exception 'SIMULATED_IN_LIVE_LEDGER' using detail = 'a live ledger holds no simulated transaction';
  end if;
  return new;
end $$;

create function internal.ledger_mode_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.key = 'ledger_mode' and new.value #>> '{}' = 'live'
     and exists (select 1 from public.ledger_transactions t where t.is_simulated) then
    raise exception 'LEDGER_HOLDS_SIMULATION' using detail = 'go live on a ledger with no simulated transactions';
  end if;
  return new;
end $$;
create trigger settings_ledger_mode_guard before insert or update on public.settings
  for each row execute function internal.ledger_mode_guard();

create function internal.require_recent_auth() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not authz.aal2() or not authz.recent_auth(make_interval(mins => internal.setting_int('reauth_window_minutes', 15))) then
    perform internal.fail('REAUTH_REQUIRED');
  end if;
end $$;

create function internal.require_key(p_key text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if p_key is null or length(p_key) not between 8 and 120 then
    perform internal.fail('VALIDATION_FAILED', 'idempotency_key');
  end if;
end $$;

-- The clipper's own profile, held while their money is asked for or their method changes, so
-- that two requests of one person follow each other.
create function internal.lock_own_clipper() returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.clipper_profiles k where k.user_id = authz.uid() for no key update;
  return internal.require_approved_clipper();
end $$;

-- ── 2. Payout methods (BR-6.19) ────────────────────────────────────────────
-- One method in use at a time. While no payout provider is chosen the only kind is the
-- simulated one: no bank account number is asked for or stored.
alter table public.payout_methods
  add column usable_from   timestamptz not null default now(),
  add column decided_by    uuid references public.profiles (id),
  add column decided_at    timestamptz,
  add column decision_note text;
create unique index payout_methods_one_in_use on public.payout_methods (clipper_id) where archived_at is null;
grant select (usable_from, decided_at, decision_note) on public.payout_methods to authenticated;

create function public.cmd_payout_method_add(p_holder_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := internal.lock_own_clipper();
  v_name text := internal.clean_text(p_holder_name, 120);
  v_old public.payout_methods;
  v_id uuid;
begin
  if not internal.ledger_is_simulated() then
    perform internal.fail('PAYOUTS_UNAVAILABLE');
  end if;
  perform internal.require_recent_auth();          -- SECURITY-PLAN §3.1
  if v_name is null or length(v_name) < 3 then
    perform internal.fail('VALIDATION_FAILED', 'holder_name');
  end if;
  if exists (select 1 from public.withdrawals w where w.clipper_id = v_uid and w.status in ('requested', 'approved')) then
    perform internal.fail('WITHDRAWAL_OPEN');
  end if;
  select * into v_old from public.payout_methods m where m.clipper_id = v_uid and m.archived_at is null for update;
  if v_old.id is not null then
    if v_old.holder_name = v_name then
      return v_old.id;
    end if;
    update public.payout_methods set archived_at = now() where id = v_old.id;
  end if;
  -- The first method may be used as soon as finance verifies it. One that follows another waits:
  -- somebody who got into the account must not redirect the next payout.
  insert into public.payout_methods (clipper_id, kind, holder_name, usable_from)
  values (v_uid, 'simulated', v_name,
          case when exists (select 1 from public.payout_methods m where m.clipper_id = v_uid)
               then now() + make_interval(hours => internal.setting_int('payout_method_change_delay_hours', 48)) else now() end)
  returning id into v_id;
  perform internal.audit_write('payout_method.added', 'payout_methods', v_id,
    case when v_old.id is not null then jsonb_build_object('replaced', v_old.id) end, jsonb_build_object('kind', 'simulated'));
  perform internal.notify_agency(array['finance']::public.member_role[], 'payout_method.added',
    'وسيلة صرف جديدة بانتظار التوثيق', 'A payout method is waiting to be verified', '/admin/withdrawals?show=methods');
  if v_old.id is not null then
    perform internal.notify(v_uid, 'payout_method.changed', 'تغيّرت وسيلة الصرف في حسابك. إن لم تكن أنت فغيّر كلمة مرورك وراسلنا.',
      'Your payout method was changed. If this was not you, change your password and write to us.', '/clipper/withdrawals');
  end if;
  return v_id;
end $$;

create function public.cmd_payout_method_decide(p_method uuid, p_verified boolean, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.payout_methods;
  v_note text;
begin
  perform internal.require_agency_role('finance');
  if p_verified is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  select * into v_row from public.payout_methods m where m.id = p_method for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_row.clipper_id = authz.uid() then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;
  if v_row.archived_at is not null or v_row.verified then
    perform internal.fail('INVALID_STATE');
  end if;
  v_note := case when p_verified then internal.clean_text(p_note, 1000) else internal.required_reason(p_note) end;
  update public.payout_methods
     set verified = p_verified, decided_by = authz.uid(), decided_at = now(), decision_note = v_note,
         archived_at = case when not p_verified then now() end
   where id = p_method;
  perform internal.audit_write(case when p_verified then 'payout_method.verified' else 'payout_method.refused' end,
    'payout_methods', p_method, null, jsonb_build_object('note', v_note));
  if p_verified then
    perform internal.notify(v_row.clipper_id, 'payout_method.verified', 'وُثّقت وسيلة الصرف', 'Your payout method was verified', '/clipper/withdrawals');
  else
    perform internal.notify(v_row.clipper_id, 'payout_method.refused', 'لم تُقبل وسيلة الصرف، والسبب في صفحة السحب', 'Your payout method was not accepted; the reason is on the withdrawals page', '/clipper/withdrawals');
  end if;
end $$;

-- ── 3. Withdrawals ─────────────────────────────────────────────────────────
alter table public.withdrawals add column idempotency_key text unique;
-- Who prepared, approved and paid is the agency's own; a clipper reads the outcome.
revoke select on public.withdrawals from authenticated;
grant select (id, clipper_id, amount, payout_method_id, status, paid_at, provider_ref, rejection_note, is_simulated, is_demo, created_at, updated_at)
  on public.withdrawals to authenticated;

create or replace function internal.reward_stats_refresh(p_campaign uuid, p_clipper uuid) returns void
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
           withdrawing = internal.ledger_balance_of('clipper_withdrawing', null, null, p_clipper),
           paid_total = (select coalesce(sum(w.amount), 0) from public.withdrawals w where w.clipper_id = p_clipper and w.status = 'paid'),
           approved_views = (select coalesce(sum(k.approved_views), 0) from public.clips k
                              where k.clipper_id = p_clipper and k.status in ('approved', 'suspended')),
           updated_at = now()
     where clipper_id = p_clipper;
  end if;
end $$;

create function public.cmd_withdrawal_request(p_amount bigint, p_method uuid, p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := internal.lock_own_clipper();
  v_known public.withdrawals;
  v_method public.payout_methods;
  v_sim boolean := internal.ledger_is_simulated();
  v_account uuid;
  v_limit jsonb;
  v_id uuid;
begin
  perform internal.require_key(p_idempotency_key);
  select * into v_known from public.withdrawals w where w.idempotency_key = p_idempotency_key;
  if found then
    if v_known.clipper_id <> v_uid or v_known.amount is distinct from p_amount or v_known.payout_method_id is distinct from p_method then
      perform internal.fail('IDEMPOTENCY_KEY_REUSED');
    end if;
    return v_known.id;
  end if;
  if coalesce(internal.setting_json('payouts_frozen') = 'true'::jsonb, false) then
    perform internal.fail('PAYOUTS_FROZEN');
  end if;
  if not v_sim then
    perform internal.fail('PAYOUTS_UNAVAILABLE');
  end if;
  perform internal.clean_amount(p_amount, true);
  if exists (select 1 from public.withdrawals w where w.clipper_id = v_uid and w.status in ('requested', 'approved')) then
    perform internal.fail('WITHDRAWAL_OPEN');       -- BR-6.18
  end if;
  if p_amount < internal.setting_int('min_withdrawal', 5000) then
    perform internal.fail('WITHDRAWAL_BELOW_MINIMUM');
  end if;
  select * into v_method from public.payout_methods m where m.id = p_method and m.clipper_id = v_uid and m.archived_at is null for share;
  if not found or not v_method.verified then
    perform internal.fail('PAYOUT_METHOD_UNVERIFIED');
  end if;
  if v_method.usable_from > now() then
    perform internal.fail('PAYOUT_METHOD_WAITING');
  end if;
  v_account := internal.ledger_account('clipper_available', null, null, v_uid);
  perform 1 from public.ledger_balances b where b.account_id = v_account for update;
  if internal.ledger_balance_of('clipper_available', null, null, v_uid) < p_amount then
    perform internal.fail('BALANCE_INSUFFICIENT');
  end if;
  v_limit := public.cmd_rate_limit('withdrawal_request', v_uid::text);
  if not (v_limit ->> 'allowed')::boolean then
    perform internal.fail('RATE_LIMITED', v_limit ->> 'retry_after_seconds');
  end if;

  insert into public.withdrawals (clipper_id, amount, payout_method_id, is_simulated, idempotency_key)
  values (v_uid, p_amount, p_method, v_sim, p_idempotency_key) returning id into v_id;
  perform internal.ledger_transfer('withdrawal_requested', 'withdrawal:' || v_id::text || ':requested',
    v_account, internal.ledger_account('clipper_withdrawing', null, null, v_uid), p_amount, v_sim, v_uid, null, null, v_id);
  perform internal.reward_stats_refresh(null, v_uid);
  perform internal.audit_write('withdrawal.requested', 'withdrawals', v_id, null, jsonb_build_object('amount', p_amount, 'simulated', v_sim));
  perform internal.notify_agency(array['finance']::public.member_role[], 'withdrawal.requested',
    'طلب سحب جديد', 'A new withdrawal request', '/admin/withdrawals');
  return v_id;
end $$;

-- What stops money leaving, for the agency's eyes. The clipper reads only that checks go on.
create function internal.payout_block(p_clipper uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when coalesce(internal.setting_json('payouts_frozen') = 'true'::jsonb, false) then 'frozen'
    when (select k.status from public.clipper_profiles k where k.user_id = p_clipper) is distinct from 'approved' then 'clipper'   -- BR-8.4
    when exists (select 1 from public.fraud_flags f left join public.clips k on k.id = f.clip_id
                  where f.status = 'open' and (f.clipper_id = p_clipper or k.clipper_id = p_clipper)) then 'flag'                 -- BR-6.20
    when exists (select 1 from public.clips k join public.reward_holds h on h.clip_id = k.id and h.status = 'released'
                  where k.clipper_id = p_clipper and k.status = 'suspended') then 'suspended_clip'
  end
$$;

-- BR-1.2: whoever accepted one of the clipper's rewarded clips, and the clipper, take no part in paying.
create function internal.payout_conflict(p_clipper uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_clipper = p_user or exists (
    select 1 from public.clip_reviews r join public.clips k on k.id = r.clip_id
     where k.clipper_id = p_clipper and r.reviewer_id = p_user and r.reviewer_side = 'agency' and r.decision = 'approve'
       and exists (select 1 from public.reward_holds h where h.clip_id = k.id and h.status = 'released'))
$$;

create function internal.withdrawal_for_finance(p_withdrawal uuid) returns public.withdrawals
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.withdrawals;
begin
  perform internal.require_agency_role('finance');
  select * into v_row from public.withdrawals w where w.id = p_withdrawal for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  return v_row;
end $$;

create function internal.withdrawal_checks(p_row public.withdrawals) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_block text := internal.payout_block(p_row.clipper_id);
begin
  if v_block = 'frozen' then
    perform internal.fail('PAYOUTS_FROZEN');
  elsif v_block is not null then
    perform internal.fail('PAYOUT_BLOCKED', v_block);
  end if;
  if p_row.clipper_id = authz.uid() or (internal.dual_control_on() and internal.payout_conflict(p_row.clipper_id, authz.uid())) then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;
end $$;

create function public.cmd_withdrawal_approve(p_withdrawal uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.withdrawals := internal.withdrawal_for_finance(p_withdrawal);
begin
  perform internal.require_recent_auth();
  if v_row.status <> 'requested' then
    perform internal.fail('INVALID_STATE');
  end if;
  perform internal.withdrawal_checks(v_row);
  update public.withdrawals set status = 'approved', prepared_by = authz.uid(), approved_by = authz.uid(), approved_at = now() where id = p_withdrawal;
  perform internal.audit_write('withdrawal.approved', 'withdrawals', p_withdrawal, jsonb_build_object('status', 'requested'),
    jsonb_build_object('status', 'approved', 'amount', v_row.amount, 'same_person', internal.payout_conflict(v_row.clipper_id, authz.uid())));
  perform internal.notify(v_row.clipper_id, 'withdrawal.approved', 'اعتُمد طلب السحب', 'Your withdrawal was approved', '/clipper/withdrawals');
end $$;

-- BR-6.9, BR-6.21: a second person records that the transfer was made, with its reference.
create function public.cmd_withdrawal_pay(p_withdrawal uuid, p_reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.withdrawals := internal.withdrawal_for_finance(p_withdrawal);
  v_reference text := internal.clean_text(p_reference, 120);
begin
  perform internal.require_recent_auth();
  if v_reference is null or length(v_reference) < 3 then
    perform internal.fail('VALIDATION_FAILED', 'reference');
  end if;
  if v_row.status = 'paid' and v_row.paid_by = authz.uid() and v_row.provider_ref = v_reference then
    return;                                         -- the same press twice
  end if;
  if v_row.status <> 'approved' then
    perform internal.fail('INVALID_STATE');
  end if;
  perform internal.withdrawal_checks(v_row);
  if v_row.approved_by = authz.uid() and internal.dual_control_on() then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;
  perform internal.ledger_transfer('withdrawal_paid', 'withdrawal:' || p_withdrawal::text || ':paid',
    internal.ledger_account('clipper_withdrawing', null, null, v_row.clipper_id), internal.ledger_account('payout_clearing'),
    v_row.amount, v_row.is_simulated, authz.uid(), null, null, p_withdrawal, null, v_reference);
  update public.withdrawals set status = 'paid', paid_by = authz.uid(), paid_at = now(), provider_ref = v_reference where id = p_withdrawal;
  perform internal.reward_stats_refresh(null, v_row.clipper_id);
  perform internal.audit_write('withdrawal.paid', 'withdrawals', p_withdrawal, jsonb_build_object('status', 'approved'),
    jsonb_build_object('status', 'paid', 'amount', v_row.amount, 'reference', v_reference, 'simulated', v_row.is_simulated,
      'same_person', v_row.approved_by = authz.uid()));
  perform internal.notify(v_row.clipper_id, 'withdrawal.paid', 'صُرف طلب السحب', 'Your withdrawal was paid', '/clipper/withdrawals');
end $$;

-- The whole amount goes back to where it came from (BR-6.10).
create function internal.withdrawal_return(p_row public.withdrawals, p_kind public.txn_kind, p_memo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform internal.ledger_transfer(p_kind, 'withdrawal:' || p_row.id::text || ':returned',
    internal.ledger_account('clipper_withdrawing', null, null, p_row.clipper_id),
    internal.ledger_account('clipper_available', null, null, p_row.clipper_id),
    p_row.amount, p_row.is_simulated, authz.uid(), null, null, p_row.id, null, p_memo);
  perform internal.reward_stats_refresh(null, p_row.clipper_id);
end $$;

create function public.cmd_withdrawal_reject(p_withdrawal uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.withdrawals := internal.withdrawal_for_finance(p_withdrawal);
  v_reason text := internal.required_reason(p_reason);
begin
  if v_row.clipper_id = authz.uid() then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;
  if v_row.status not in ('requested', 'approved') then
    perform internal.fail('INVALID_STATE');
  end if;
  perform internal.withdrawal_return(v_row, 'withdrawal_rejected', v_reason);
  update public.withdrawals set status = 'rejected', rejection_note = v_reason where id = p_withdrawal;
  perform internal.audit_write('withdrawal.rejected', 'withdrawals', p_withdrawal, jsonb_build_object('status', v_row.status),
    jsonb_build_object('status', 'rejected', 'amount', v_row.amount, 'reason', v_reason));
  perform internal.notify(v_row.clipper_id, 'withdrawal.rejected', 'رُفض طلب السحب وعاد المبلغ إلى رصيدك', 'Your withdrawal was refused and the amount is back in your balance', '/clipper/withdrawals');
end $$;

create function public.cmd_withdrawal_cancel(p_withdrawal uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.withdrawals;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_row from public.withdrawals w where w.id = p_withdrawal and w.clipper_id = authz.uid() for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_row.status <> 'requested' then
    perform internal.fail('INVALID_STATE');
  end if;
  perform internal.withdrawal_return(v_row, 'withdrawal_cancelled', 'cancelled by the clipper');
  update public.withdrawals set status = 'cancelled' where id = p_withdrawal;
  perform internal.audit_write('withdrawal.cancelled', 'withdrawals', p_withdrawal, jsonb_build_object('status', 'requested'), jsonb_build_object('status', 'cancelled'));
end $$;

-- ── 4. Readers ─────────────────────────────────────────────────────────────
create function public.clipper_withdrawals() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'available', internal.ledger_balance_of('clipper_available', null, null, me.id),
           'withdrawing', internal.ledger_balance_of('clipper_withdrawing', null, null, me.id),
           'paid', (select coalesce(sum(w.amount), 0) from public.withdrawals w where w.clipper_id = me.id and w.status = 'paid'),
           'is_simulated', internal.ledger_is_simulated(),
           'minimum', internal.setting_int('min_withdrawal', 5000),
           'frozen', coalesce(internal.setting_json('payouts_frozen') = 'true'::jsonb, false),
           'approved', authz.clipper_approved(),
           'change_delay_hours', internal.setting_int('payout_method_change_delay_hours', 48),
           'method', (select jsonb_build_object('id', m.id, 'kind', m.kind, 'holder_name', m.holder_name, 'iban_last4', m.iban_last4,
                               'verified', m.verified, 'usable_from', m.usable_from, 'created_at', m.created_at)
                        from public.payout_methods m where m.clipper_id = me.id and m.archived_at is null),
           -- The last refusal, while nothing has taken its place.
           'refused', (select jsonb_build_object('holder_name', m.holder_name, 'note', m.decision_note, 'at', m.decided_at)
                         from (select * from public.payout_methods x where x.clipper_id = me.id order by x.created_at desc, x.id limit 1) m
                        where m.archived_at is not null and not m.verified and m.decided_at is not null),
           'items', coalesce((
             select jsonb_agg(jsonb_build_object('id', w.id, 'amount', w.amount, 'status', w.status, 'created_at', w.created_at, 'paid_at', w.paid_at,
                      'reference', w.provider_ref, 'note', w.rejection_note, 'holder_name', m.holder_name, 'is_simulated', w.is_simulated)
                      order by w.created_at desc, w.id)
               from (select * from public.withdrawals y where y.clipper_id = me.id order by y.created_at desc, y.id limit 100) w
               join public.payout_methods m on m.id = w.payout_method_id), '[]'::jsonb))
    from (select authz.clipper_id() as id) me
   where me.id is not null
$$;

create function public.withdrawals_queue(p_show text default 'open')
returns table (
  withdrawal_id uuid, clipper_id uuid, clipper_name text, full_name text, amount bigint, status public.withdrawal_status,
  method_kind public.payout_kind, holder_name text, iban_last4 text, created_at timestamptz,
  approved_at timestamptz, approved_by_name text, paid_at timestamptz, paid_by_name text, reference text, note text,
  blocked text, conflict boolean, approved_by_me boolean, dual_control boolean, is_simulated boolean
)
language sql stable security definer set search_path = '' as $$
  select w.id, w.clipper_id, k.display_name, p.full_name, w.amount, w.status, m.kind, m.holder_name, m.iban_last4, w.created_at,
         w.approved_at, a.full_name, w.paid_at, b.full_name, w.provider_ref, w.rejection_note,
         case when w.status in ('requested', 'approved') then internal.payout_block(w.clipper_id) end,
         internal.payout_conflict(w.clipper_id, authz.uid()), coalesce(w.approved_by = authz.uid(), false), internal.dual_control_on(), w.is_simulated
    from public.withdrawals w
    join public.clipper_profiles k on k.user_id = w.clipper_id
    join public.profiles p on p.id = w.clipper_id
    join public.payout_methods m on m.id = w.payout_method_id
    left join public.profiles a on a.id = w.approved_by
    left join public.profiles b on b.id = w.paid_by
   where authz.has_agency_role('finance')
     and case p_show when 'open' then w.status in ('requested', 'approved') when 'paid' then w.status = 'paid'
                     when 'closed' then w.status in ('rejected', 'cancelled') else false end
   order by case when p_show = 'open' then w.created_at end, w.created_at desc, w.id
   limit 500
$$;

create function public.payout_methods_queue()
returns table (method_id uuid, clipper_id uuid, clipper_name text, full_name text, kind public.payout_kind, holder_name text, iban_last4 text,
               created_at timestamptz, replaces boolean)
language sql stable security definer set search_path = '' as $$
  select m.id, m.clipper_id, k.display_name, p.full_name, m.kind, m.holder_name, m.iban_last4, m.created_at,
         exists (select 1 from public.payout_methods x where x.clipper_id = m.clipper_id and x.id <> m.id and x.verified)
    from public.payout_methods m
    join public.clipper_profiles k on k.user_id = m.clipper_id
    join public.profiles p on p.id = m.clipper_id
   where authz.has_agency_role('finance') and m.archived_at is null and not m.verified
   order by m.created_at, m.id
   limit 500
$$;

-- ── 5. What withdrawing changes elsewhere ──────────────────────────────────
-- Money on its way out cannot be taken back by a reversal: finance refuses the request first,
-- the amount returns to the balance, and the reversal takes it from there.
create or replace function public.cmd_clip_reverse(p_flag uuid, p_reason_code text, p_note text, p_idempotency_key text) returns jsonb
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
  if v_available < v_released and exists (select 1 from public.withdrawals w where w.clipper_id = v_clip.clipper_id and w.status in ('requested', 'approved')) then
    perform internal.fail('WITHDRAWAL_OPEN');
  end if;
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

-- A reversed reward the clipper had already drawn: the part that was not recovered is not theirs
-- to withdraw, so it is reported on its own and never as released.
create or replace function public.clipper_clip_results(p_clip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_acc public.reward_accruals;
  v_review public.clip_reviews;
  v_settled timestamptz;
  v_end timestamptz;
begin
  select * into v_clip from public.clips k where k.id = p_clip and k.clipper_id = authz.uid();
  if not found then
    return null;
  end if;
  select * into v_acc from public.reward_accruals r where r.clip_id = p_clip;
  select c.settled_at into v_settled from public.campaigns c where c.id = v_clip.campaign_id;
  v_end := internal.clip_window_end(p_clip);
  if v_clip.status in ('rejected', 'reversed') then
    v_review := internal.clip_last_rejection(p_clip);
  end if;
  return jsonb_build_object(
    'figure', internal.clip_figure(p_clip),
    'window_ends_at', v_end,
    'window_open', v_clip.status not in ('rejected', 'reversed') and v_settled is null and v_end > now(),
    'readings', coalesce((
      select jsonb_agg(jsonb_build_object('snapshot_id', s.id, 'views', s.views, 'source', s.source, 'captured_at', s.captured_at, 'counted', coalesce(s.counted, false))
                       order by s.captured_at desc, s.id)
        from public.view_snapshots s where s.clip_id = p_clip and s.status = 'approved'), '[]'::jsonb),
    'reward', jsonb_build_object(
      'reserved', coalesce(v_acc.reserved, 0), 'held', coalesce(v_acc.accrued - v_acc.released - v_acc.reversed, 0),
      'released', coalesce(v_acc.released, 0) - coalesce((select sum(v.shortfall) from public.reward_reversals v where v.clip_id = p_clip), 0)::bigint, 'unrecovered', coalesce((select sum(v.shortfall) from public.reward_reversals v where v.clip_id = p_clip), 0)::bigint, 'reversed', coalesce(v_acc.reversed, 0), 'uncovered', coalesce(v_acc.uncovered, 0),
      'is_simulated', internal.ledger_is_simulated()),
    'can_appeal', v_review.id is not null and internal.appeal_until(v_review.at) > now()
      and not exists (select 1 from public.appeals a where a.clip_id = p_clip and (a.status = 'open' or (a.review_id = v_review.id and a.status <> 'withdrawn'))),
    'appeal_until', case when v_review.id is not null then internal.appeal_until(v_review.at) end,
    'appeals', coalesce((
      select jsonb_agg(jsonb_build_object('appeal_id', a.id, 'body', a.body, 'status', a.status, 'created_at', a.created_at,
               'decided_at', a.decided_at, 'decision_note', a.decision_note) order by a.created_at desc, a.id)
        from public.appeals a where a.clip_id = p_clip), '[]'::jsonb));
end $$;

create or replace function public.clip_reward_detail(p_clip uuid) returns jsonb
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
      'min_views_mode', coalesce(v_terms ->> 'min_views_mode', v_mode), 'clip_cap', v_terms -> 'clip_cap', 'clipper_cap', v_terms -> 'clipper_cap',
      'hold_days', v_terms -> 'hold_days', 'earning_window_days', v_terms -> 'earning_window_days') end,
    'approved_views', v_clip.approved_views,
    'reward', jsonb_build_object(
      'target', case when v_terms is not null and v_clip.status not in ('rejected', 'reversed')
                     then internal.reward_target(v_terms, v_clip.approved_views, true, v_mode, v_room) end,
      'reserved', coalesce(v_acc.reserved, 0), 'held', coalesce(v_acc.accrued - v_acc.released - v_acc.reversed, 0),
      'released', coalesce(v_acc.released, 0) - coalesce((select sum(v.shortfall) from public.reward_reversals v where v.clip_id = p_clip), 0)::bigint, 'unrecovered', coalesce((select sum(v.shortfall) from public.reward_reversals v where v.clip_id = p_clip), 0)::bigint, 'reversed', coalesce(v_acc.reversed, 0), 'uncovered', coalesce(v_acc.uncovered, 0),
      'clipper_room', v_room, 'budget_left', internal.ledger_balance_of('campaign_budget', null, v_clip.campaign_id),
      'is_simulated', internal.ledger_is_simulated()),
    'readings', coalesce((
      select jsonb_agg(jsonb_build_object('snapshot_id', s.id, 'views', s.views, 'source', s.source, 'status', s.status,
               'counted', s.counted, 'captured_at', s.captured_at, 'recorded_at', s.created_at, 'recorded_by_name', w.full_name,
               'recorded_by_me', coalesce(s.recorded_by = authz.uid(), false), 'in_window', s.captured_at <= v_end,
               'can_decide', s.status = 'recorded' and authz.has_agency_role('reviewer')
                             and (s.recorded_by is distinct from authz.uid() or not internal.dual_control_on()),
               'proof', case when f.id is not null and f.removed_at is null then jsonb_build_object('file_id', f.id, 'mime', f.mime, 'size_bytes', f.size_bytes) end,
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

create or replace function public.clipper_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'pending', internal.ledger_balance_of('clipper_pending', null, null, me.id),
           'available', internal.ledger_balance_of('clipper_available', null, null, me.id),
           'withdrawing', internal.ledger_balance_of('clipper_withdrawing', null, null, me.id),
           'reserved', (select coalesce(sum(r.reserved), 0) from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.clipper_id = me.id),
           'reversed', (select coalesce(sum(r.reversed), 0) from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.clipper_id = me.id),
           -- Paid to the clipper since the first of this month, in the agency's own time.
           'paid_month', (select coalesce(sum(w.amount), 0) from public.withdrawals w where w.clipper_id = me.id and w.status = 'paid'
                             and w.paid_at >= date_trunc('month', now() at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh'),
           'is_simulated', internal.ledger_is_simulated(),
           'next_release_at', (select min(h.release_at) from public.reward_holds h where h.clipper_id = me.id and h.status = 'held' and h.release_at > now()),
           'views', internal.views_figure(null, me.id),
           'open_appeals', (select count(*) from public.appeals a where a.clipper_id = me.id and a.status = 'open'),
           'recent', coalesce((
             select jsonb_agg(jsonb_build_object('clip_id', k.id, 'status', k.status, 'platform', k.platform,
                      'campaign_title_ar', c.title_ar, 'campaign_title_en', c.title_en, 'submitted_at', k.submitted_at,
                      'figure', internal.clip_figure(k.id)) order by k.submitted_at, k.id)
               from (select * from public.clips x where x.clipper_id = me.id and x.status not in ('rejected', 'reversed')
                      order by x.submitted_at desc, x.id limit 10) k
               join public.campaigns c on c.id = k.campaign_id), '[]'::jsonb))
    from (select authz.clipper_id() as id) me
   where me.id is not null
$$;

-- The withdrawal settings open to the owner now that something reads them.
create or replace function internal.setting_rules() returns table (key text, kind text, rule jsonb)
language sql immutable set search_path = '' as $$
  values
    ('require_dual_control',        'bool',   '{}'::jsonb),
    ('close_submissions_pct',       'int',    '{"min":1,"max":100}'),
    ('earning_window_days',         'int',    '{"min":1,"max":365}'),
    ('hold_days',                   'int',    '{"min":0,"max":90}'),
    ('min_views_mode',              'choice', '{"options":["threshold","excess"]}'),
    ('fix_window_hours',            'int',    '{"min":1,"max":720}'),
    ('appeal_window_days',          'int',    '{"min":1,"max":90}'),
    ('fraud_thresholds',            'map',    '{"keys":["view_jump_pct"],"min":1,"max":100000,"null_ok":true}'),
    ('evidence_retention_months',   'int',    '{"min":1,"max":120}'),
    ('vat_rate',                    'decimal','{"min":0,"max":100}'),
    ('vat_base',                    'choice', '{"options":["fee_only","full"],"null_ok":true}'),
    ('clipper_signup',              'choice', '{"options":["application","invite_only"]}'),
    ('clipper_min_age',             'int',    '{"min":13,"max":99}'),
    ('social_accounts_max',         'int',    '{"min":1,"max":50}'),
    ('social_account_claim_hours',  'int',    '{"min":1,"max":720}'),
    ('campaign_content_max_items',  'int',    '{"min":1,"max":500}'),
    ('upload_limits_mb',            'map',    '{"keys":["video","image","document"],"min":1,"max":5120}'),
    ('invite_ttl_days',             'int',    '{"min":1,"max":30}'),
    ('reauth_window_minutes',       'int',    '{"min":5,"max":120}'),
    ('session_idle_minutes_agency', 'int',    '{"min":15,"max":1440}'),
    ('session_idle_minutes_other',  'int',    '{"min":60,"max":129600}'),
    ('min_withdrawal',              'int',    '{"min":100,"max":100000000}'),
    ('payouts_frozen',              'bool',   '{}'),
    ('payout_method_change_delay_hours', 'int', '{"min":0,"max":720}'),
    ('rate_limits',                 'limits', '{"max":100000,"minutes":43200}')
$$;
