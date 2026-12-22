-- Clip Mode · 0005 · The ledger (docs/specs/BUSINESS-RULES.md §6).
--
-- Double entry, append-only. Sign convention, the same for every account:
--     credit  → the account's balance goes up
--     debit   → the account's balance goes down
-- Moving money from A to B is "debit A, credit B". Every transaction's debits equal its
-- credits, so the sum of all balances is always zero; the `external` account carries the
-- negative counterpart of all money that has entered the system.
--
-- Guarantees enforced here, in the database, regardless of the calling code:
--   G1  a transaction whose debits ≠ credits cannot be committed
--   G2  no account goes below zero (except `external` and `adjustments`)
--   G3  transactions and entries can never be updated, deleted or truncated
--   G4  an idempotency key posts at most once
--   G5  entries can only be written together with their transaction header
--   G6  while settings.ledger_mode = 'simulated', only simulated transactions are accepted (D7)

create table public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

create table public.ledger_accounts (
  id             uuid primary key default gen_random_uuid(),
  kind           public.account_kind not null,
  org_id         uuid references public.organizations (id) on delete restrict,
  campaign_id    uuid references public.campaigns (id) on delete restrict,
  clipper_id     uuid references public.clipper_profiles (user_id) on delete restrict,
  currency       char(3) not null default 'SAR' check (currency = 'SAR'),
  allow_negative boolean not null default false,
  created_at     timestamptz not null default now(),
  constraint ledger_accounts_scope unique nulls not distinct (kind, org_id, campaign_id, clipper_id),
  -- Each kind of account belongs to exactly one kind of owner.
  constraint ledger_accounts_owner check (
    case
      when kind in ('client_funding', 'client_refundable')
        then org_id is not null and campaign_id is null and clipper_id is null
      when kind in ('campaign_budget', 'campaign_reserved')
        then campaign_id is not null and org_id is null and clipper_id is null
      when kind in ('clipper_pending', 'clipper_available', 'clipper_withdrawing')
        then clipper_id is not null and org_id is null and campaign_id is null
      else org_id is null and campaign_id is null and clipper_id is null
    end
  ),
  constraint ledger_accounts_negative_only_system check (
    allow_negative = (kind in ('external', 'adjustments'))
  )
);
create trigger ledger_accounts_immutable before update or delete on public.ledger_accounts
  for each row execute function internal.forbid_mutation();
create trigger ledger_accounts_no_truncate before truncate on public.ledger_accounts
  for each statement execute function internal.forbid_mutation();

create table public.ledger_balances (
  account_id     uuid primary key references public.ledger_accounts (id) on delete restrict,
  allow_negative boolean not null,
  balance        bigint not null default 0,
  updated_at     timestamptz not null default now(),
  constraint ledger_balances_non_negative check (allow_negative or balance >= 0)   -- G2
);

create table public.ledger_transactions (
  id              uuid primary key default gen_random_uuid(),
  kind            public.txn_kind not null,
  idempotency_key text not null unique check (length(idempotency_key) between 8 and 200),   -- G4
  request_hash    text not null,
  campaign_id     uuid references public.campaigns (id) on delete restrict,
  clip_id         uuid references public.clips (id) on delete restrict,
  withdrawal_id   uuid,                        -- FK added in the finance migration
  reverses_txn_id uuid references public.ledger_transactions (id) on delete restrict,
  memo            text,
  actor_id        uuid references public.profiles (id),
  is_simulated    boolean not null,
  created_at      timestamptz not null default now(),
  constraint ledger_transactions_adjustment_memo check (
    kind <> 'manual_adjustment' or (memo is not null and length(btrim(memo)) >= 3 and actor_id is not null)
  )
);
create index ledger_transactions_campaign on public.ledger_transactions (campaign_id);
create index ledger_transactions_clip on public.ledger_transactions (clip_id);
create index ledger_transactions_created on public.ledger_transactions (created_at);

create table public.ledger_entries (
  id         bigint generated always as identity primary key,
  txn_id     uuid not null references public.ledger_transactions (id) on delete restrict,
  account_id uuid not null references public.ledger_accounts (id) on delete restrict,
  direction  public.entry_direction not null,
  amount     bigint not null check (amount > 0),
  -- An account appears once per transaction, so a transaction never passes through an
  -- intermediate negative balance on the way to a valid one.
  unique (txn_id, account_id)
);
create index ledger_entries_account on public.ledger_entries (account_id, id);

-- ── G3: append-only ───────────────────────────────────────────────────────
create trigger ledger_transactions_immutable before update or delete on public.ledger_transactions
  for each row execute function internal.forbid_mutation();
create trigger ledger_transactions_no_truncate before truncate on public.ledger_transactions
  for each statement execute function internal.forbid_mutation();
create trigger ledger_entries_immutable before update or delete on public.ledger_entries
  for each row execute function internal.forbid_mutation();
create trigger ledger_entries_no_truncate before truncate on public.ledger_entries
  for each statement execute function internal.forbid_mutation();

-- ── Balance rows are created with their account, and only the ledger moves them ──
create function internal.ledger_accounts_create_balance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('clipmode.ledger_write', 'on', true);
  insert into public.ledger_balances (account_id, allow_negative) values (new.id, new.allow_negative);
  perform set_config('clipmode.ledger_write', 'off', true);
  return new;
end $$;
create trigger ledger_accounts_create_balance after insert on public.ledger_accounts
  for each row execute function internal.ledger_accounts_create_balance();

create function internal.ledger_balances_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('clipmode.ledger_write', true), 'off') <> 'on' then
    raise exception 'IMMUTABLE_RECORD'
      using detail = 'ledger balances change only by posting ledger entries';
  end if;
  if tg_op = 'DELETE' then
    raise exception 'IMMUTABLE_RECORD' using detail = 'ledger balances cannot be deleted';
  end if;
  return new;
end $$;
create trigger ledger_balances_guard before insert or update or delete on public.ledger_balances
  for each row execute function internal.ledger_balances_guard();
create trigger ledger_balances_no_truncate before truncate on public.ledger_balances
  for each statement execute function internal.forbid_mutation();

-- ── G6: no live money until the owner switches the ledger to live ─────────
create function internal.ledger_transactions_before_insert() returns trigger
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
  return new;
end $$;
create trigger ledger_transactions_before_insert before insert on public.ledger_transactions
  for each row execute function internal.ledger_transactions_before_insert();

-- ── G2 + G5: apply each entry to its balance ──────────────────────────────
create function internal.ledger_entries_apply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_txn_created timestamptz;
  v_delta bigint;
begin
  select created_at into v_txn_created from public.ledger_transactions where id = new.txn_id;
  if v_txn_created is distinct from now() then
    raise exception 'LEDGER_TXN_CLOSED'
      using detail = 'entries must be posted in the same database transaction as their header';
  end if;

  v_delta := case new.direction when 'credit' then new.amount else -new.amount end;
  perform set_config('clipmode.ledger_write', 'on', true);
  begin
    -- The UPDATE takes a row lock on the balance: concurrent postings to the same
    -- account queue here, so two requests can never both spend the same halala.
    update public.ledger_balances
       set balance = balance + v_delta, updated_at = now()
     where account_id = new.account_id;
  exception when check_violation then
    perform set_config('clipmode.ledger_write', 'off', true);
    raise exception 'INSUFFICIENT_BALANCE'
      using detail = format('account %s cannot go below zero', new.account_id);
  end;
  perform set_config('clipmode.ledger_write', 'off', true);
  return new;
end $$;
create trigger ledger_entries_apply before insert on public.ledger_entries
  for each row execute function internal.ledger_entries_apply();

-- ── G1: balanced, checked at commit ───────────────────────────────────────
create function internal.ledger_assert_balanced(p_txn uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_debit bigint;
  v_credit bigint;
  v_count int;
begin
  select coalesce(sum(amount) filter (where direction = 'debit'), 0),
         coalesce(sum(amount) filter (where direction = 'credit'), 0),
         count(*)
    into v_debit, v_credit, v_count
    from public.ledger_entries where txn_id = p_txn;
  if v_count < 2 or v_debit <> v_credit then
    raise exception 'LEDGER_UNBALANCED'
      using detail = format('transaction %s: %s entries, debit %s, credit %s', p_txn, v_count, v_debit, v_credit);
  end if;
end $$;

create function internal.ledger_entries_check_balanced() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform internal.ledger_assert_balanced(new.txn_id);
  return null;
end $$;

create function internal.ledger_transactions_check_balanced() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform internal.ledger_assert_balanced(new.id);
  return null;
end $$;

create constraint trigger ledger_entries_balanced after insert on public.ledger_entries
  deferrable initially deferred for each row execute function internal.ledger_entries_check_balanced();
create constraint trigger ledger_transactions_balanced after insert on public.ledger_transactions
  deferrable initially deferred for each row execute function internal.ledger_transactions_check_balanced();

-- ── Posting API (used by command functions; not callable by end users) ────

-- Returns the account for a scope, creating it on first use.
create function internal.ledger_account(
  p_kind public.account_kind,
  p_org uuid default null,
  p_campaign uuid default null,
  p_clipper uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  select id into v_id from public.ledger_accounts
   where kind = p_kind
     and org_id is not distinct from p_org
     and campaign_id is not distinct from p_campaign
     and clipper_id is not distinct from p_clipper;
  if v_id is not null then
    return v_id;
  end if;
  insert into public.ledger_accounts (kind, org_id, campaign_id, clipper_id, allow_negative)
  values (p_kind, p_org, p_campaign, p_clipper, p_kind in ('external', 'adjustments'))
  on conflict on constraint ledger_accounts_scope do nothing
  returning id into v_id;
  if v_id is null then   -- lost a race with a concurrent creator
    select id into v_id from public.ledger_accounts
     where kind = p_kind
       and org_id is not distinct from p_org
       and campaign_id is not distinct from p_campaign
       and clipper_id is not distinct from p_clipper;
  end if;
  return v_id;
end $$;

-- Posts one balanced transaction. p_entries: [{"account_id": uuid, "direction": "debit"|"credit", "amount": int}, …]
-- Replaying the same idempotency key with the same content returns the original transaction id
-- and posts nothing. Replaying it with different content is an error.
create function internal.ledger_post(
  p_kind public.txn_kind,
  p_idempotency_key text,
  p_entries jsonb,
  p_is_simulated boolean,
  p_actor uuid default null,
  p_campaign uuid default null,
  p_clip uuid default null,
  p_withdrawal uuid default null,
  p_reverses uuid default null,
  p_memo text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_hash text;
  v_existing record;
begin
  if p_entries is null or jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) < 2 then
    raise exception 'LEDGER_UNBALANCED' using detail = 'a transaction needs at least two entries';
  end if;

  select encode(extensions.digest(
           p_kind::text || '|' || coalesce(string_agg(
             (e ->> 'account_id') || ':' || (e ->> 'direction') || ':' || (e ->> 'amount'), ','
             order by (e ->> 'account_id'), (e ->> 'direction')), ''),
           'sha256'), 'hex')
    into v_hash
    from jsonb_array_elements(p_entries) as e;

  insert into public.ledger_transactions
    (kind, idempotency_key, request_hash, campaign_id, clip_id, withdrawal_id, reverses_txn_id, memo, actor_id, is_simulated)
  values
    (p_kind, p_idempotency_key, v_hash, p_campaign, p_clip, p_withdrawal, p_reverses, p_memo, p_actor, p_is_simulated)
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  if v_id is null then
    select id, request_hash into v_existing
      from public.ledger_transactions where idempotency_key = p_idempotency_key;
    if v_existing.request_hash <> v_hash then
      raise exception 'IDEMPOTENCY_KEY_REUSED'
        using detail = 'this idempotency key was already used for a different transaction';
    end if;
    return v_existing.id;
  end if;

  insert into public.ledger_entries (txn_id, account_id, direction, amount)
  select v_id,
         (e ->> 'account_id')::uuid,
         (e ->> 'direction')::public.entry_direction,
         (e ->> 'amount')::bigint
    from jsonb_array_elements(p_entries) as e
   -- Always lock balances in the same (account id) order, so two concurrent
   -- transactions touching the same pair of accounts cannot deadlock.
   order by (e ->> 'account_id');

  set constraints public.ledger_entries_balanced, public.ledger_transactions_balanced immediate;
  set constraints public.ledger_entries_balanced, public.ledger_transactions_balanced deferred;
  return v_id;
end $$;

-- Convenience wrapper: move p_amount from one account to another.
create function internal.ledger_transfer(
  p_kind public.txn_kind,
  p_idempotency_key text,
  p_from uuid,
  p_to uuid,
  p_amount bigint,
  p_is_simulated boolean,
  p_actor uuid default null,
  p_campaign uuid default null,
  p_clip uuid default null,
  p_withdrawal uuid default null,
  p_reverses uuid default null,
  p_memo text default null
) returns uuid
language sql security definer set search_path = '' as $$
  select internal.ledger_post(
    p_kind, p_idempotency_key,
    jsonb_build_array(
      jsonb_build_object('account_id', p_from, 'direction', 'debit',  'amount', p_amount),
      jsonb_build_object('account_id', p_to,   'direction', 'credit', 'amount', p_amount)),
    p_is_simulated, p_actor, p_campaign, p_clip, p_withdrawal, p_reverses, p_memo);
$$;

-- ── Reconciliation (BR-6.16) ──────────────────────────────────────────────
-- Returns one row per problem; an empty result means the ledger is consistent.
create function internal.ledger_reconcile()
returns table (problem text, ref uuid, expected bigint, actual bigint)
language sql stable security definer set search_path = '' as $$
  -- 1. every stored balance equals the sum of its entries
  select 'BALANCE_MISMATCH', b.account_id, coalesce(s.total, 0), b.balance
    from public.ledger_balances b
    left join (
      select account_id,
             sum(case direction when 'credit' then amount else -amount end)::bigint as total
        from public.ledger_entries group by account_id
    ) s using (account_id)
   where b.balance <> coalesce(s.total, 0)
  union all
  -- 2. every transaction is balanced
  select 'TXN_UNBALANCED', t.id, 0,
         coalesce(sum(case e.direction when 'credit' then e.amount else -e.amount end), 0)::bigint
    from public.ledger_transactions t
    left join public.ledger_entries e on e.txn_id = t.id
   group by t.id
  having coalesce(sum(case e.direction when 'credit' then e.amount else -e.amount end), 0) <> 0
      or count(e.id) < 2
  union all
  -- 3. the whole ledger sums to zero
  select 'LEDGER_NOT_ZERO', null::uuid, 0, total
    from (select coalesce(sum(balance), 0)::bigint as total from public.ledger_balances) z
   where total <> 0
  union all
  -- 4. every account has a balance row
  select 'BALANCE_ROW_MISSING', a.id, 0, 0
    from public.ledger_accounts a
    left join public.ledger_balances b on b.account_id = a.id
   where b.account_id is null;
$$;
