-- Clip Mode · 0027 · Funding corrections, client refunds, invoices, reports, the ledger's own
-- pages and the hourly reconciliation (BR-6.1, 6.11, 6.12, 6.16, 6.24, BR-7.7).

-- ── 1. A payment entered by mistake ────────────────────────────────────────
-- Nothing is deleted: the entry is answered by its opposite, and the record says why.
alter table public.funding_records add column voided_by uuid references public.profiles (id), add column voided_at timestamptz, add column void_reason text;

create function public.cmd_funding_void(p_record uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.funding_records;
  v_campaign public.campaigns;
  v_reason text := internal.required_reason(p_reason);
  v_source uuid;
begin
  perform internal.require_agency_role('finance');
  select c.* into v_campaign from public.campaigns c
   where c.id = (select f.campaign_id from public.funding_records f where f.id = p_record) for no key update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  select * into v_row from public.funding_records f where f.id = p_record for update;
  if v_row.status <> 'pending' then
    perform internal.fail('INVALID_STATE');
  end if;
  select t.id into v_source from public.ledger_transactions t where t.idempotency_key = 'funding:' || p_record::text;
  perform 1 from public.ledger_balances b where b.account_id = internal.ledger_account('client_funding', v_campaign.org_id) for update;
  if internal.ledger_balance_of('client_funding', v_campaign.org_id) < v_row.amount then
    perform internal.fail('BALANCE_INSUFFICIENT');
  end if;
  perform internal.ledger_transfer('funding_voided', 'funding:' || p_record::text || ':void',
    internal.ledger_account('client_funding', v_campaign.org_id), internal.ledger_account('external'),
    v_row.amount, v_row.is_simulated, authz.uid(), v_row.campaign_id, null, null, v_source, v_reason);
  update public.funding_records set status = 'failed', voided_by = authz.uid(), voided_at = now(), void_reason = v_reason where id = p_record;
  perform internal.audit_write('funding.voided', 'funding_records', p_record, jsonb_build_object('status', 'pending', 'amount', v_row.amount),
    jsonb_build_object('campaign_id', v_row.campaign_id, 'reason', v_reason, 'simulated', v_row.is_simulated));
end $$;

-- ── 2. What is left goes back to the client (BR-6.12) ──────────────────────
-- Two people: one asks, another completes. `carry_over` keeps it as the client's balance for
-- their next campaign instead of sending it out.
create table public.refunds (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations (id) on delete restrict,
  kind            text not null check (kind in ('refund', 'carry_over')),
  amount          bigint not null check (amount > 0),
  status          text not null default 'requested' check (status in ('requested', 'completed', 'cancelled')),
  reason          text not null check (length(btrim(reason)) >= 3),
  reference       text,
  prepared_by     uuid not null references public.profiles (id),
  completed_by    uuid references public.profiles (id),
  completed_at    timestamptz,
  cancelled_by    uuid references public.profiles (id),
  cancelled_at    timestamptz,
  cancel_note     text,
  txn_id          uuid references public.ledger_transactions (id) on delete restrict,
  idempotency_key text not null unique check (length(idempotency_key) between 8 and 120),
  is_simulated    boolean not null,
  created_at      timestamptz not null default now(),
  check (status <> 'completed' or (completed_by is not null and completed_at is not null and txn_id is not null)),
  check (status <> 'completed' or kind <> 'refund' or reference is not null),
  check (status <> 'cancelled' or (cancelled_by is not null and cancel_note is not null))
);
create index refunds_org on public.refunds (org_id, created_at desc);
create unique index refunds_one_open_per_client on public.refunds (org_id) where status = 'requested';
alter table public.refunds enable row level security;
alter table public.refunds force row level security;
revoke all on public.refunds from public, anon, authenticated;

create function public.cmd_refund_request(p_org uuid, p_kind text, p_amount bigint, p_reason text, p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_known public.refunds;
  v_reason text;
  v_id uuid;
begin
  perform internal.require_agency_role('finance');
  perform internal.require_key(p_idempotency_key);
  perform 1 from public.organizations o where o.id = p_org and o.type = 'brand' for no key update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  select * into v_known from public.refunds r where r.idempotency_key = p_idempotency_key;
  if found then
    if v_known.org_id <> p_org or v_known.amount is distinct from p_amount or v_known.kind is distinct from p_kind then
      perform internal.fail('IDEMPOTENCY_KEY_REUSED');
    end if;
    return v_known.id;
  end if;
  if p_kind is null or p_kind not in ('refund', 'carry_over') then
    perform internal.fail('VALIDATION_FAILED', 'kind');
  end if;
  perform internal.clean_amount(p_amount, true);
  v_reason := internal.required_reason(p_reason);
  if exists (select 1 from public.refunds r where r.org_id = p_org and r.status = 'requested') then
    perform internal.fail('REFUND_OPEN');
  end if;
  if internal.ledger_balance_of('client_refundable', p_org) < p_amount then
    perform internal.fail('BALANCE_INSUFFICIENT');
  end if;
  insert into public.refunds (org_id, kind, amount, reason, prepared_by, idempotency_key, is_simulated)
  values (p_org, p_kind, p_amount, v_reason, authz.uid(), p_idempotency_key, internal.ledger_is_simulated()) returning id into v_id;
  perform internal.audit_write('refund.requested', 'refunds', v_id, null,
    jsonb_build_object('org_id', p_org, 'kind', p_kind, 'amount', p_amount, 'reason', v_reason));
  perform internal.notify_agency(array['finance']::public.member_role[], 'refund.requested', 'مبلغ مردود لعميل بانتظار شخص ثانٍ', 'A client refund is waiting for a second person', '/admin/withdrawals?show=refunds');
  return v_id;
end $$;

create function internal.refund_for_finance(p_refund uuid) returns public.refunds
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.refunds;
begin
  perform internal.require_agency_role('finance');
  select * into v_row from public.refunds r where r.id = p_refund for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  return v_row;
end $$;

create function public.cmd_refund_complete(p_refund uuid, p_reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.refunds := internal.refund_for_finance(p_refund);
  v_reference text := internal.clean_text(p_reference, 120);
  v_from uuid;
  v_txn uuid;
begin
  perform internal.require_recent_auth();
  if v_row.kind = 'refund' and (v_reference is null or length(v_reference) < 3) then
    perform internal.fail('VALIDATION_FAILED', 'reference');
  end if;
  if v_row.status <> 'requested' then
    perform internal.fail('INVALID_STATE');
  end if;
  if v_row.prepared_by = authz.uid() and internal.dual_control_on() then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;
  if not internal.ledger_is_simulated() then
    perform internal.fail('PAYOUTS_UNAVAILABLE');
  end if;
  v_from := internal.ledger_account('client_refundable', v_row.org_id);
  perform 1 from public.ledger_balances b where b.account_id = v_from for update;
  if internal.ledger_balance_of('client_refundable', v_row.org_id) < v_row.amount then
    perform internal.fail('BALANCE_INSUFFICIENT');
  end if;
  v_txn := internal.ledger_transfer(
    case when v_row.kind = 'refund' then 'refund_paid' else 'balance_carried' end::public.txn_kind, 'refund:' || p_refund::text,
    v_from, case when v_row.kind = 'refund' then internal.ledger_account('external') else internal.ledger_account('client_funding', v_row.org_id) end,
    v_row.amount, v_row.is_simulated, authz.uid(), null, null, null, null, coalesce(v_reference, v_row.reason));
  update public.refunds set status = 'completed', reference = v_reference, completed_by = authz.uid(), completed_at = now(), txn_id = v_txn where id = p_refund;
  perform internal.audit_write('refund.completed', 'refunds', p_refund, jsonb_build_object('status', 'requested'),
    jsonb_build_object('status', 'completed', 'org_id', v_row.org_id, 'kind', v_row.kind, 'amount', v_row.amount, 'reference', v_reference,
      'simulated', v_row.is_simulated, 'same_person', v_row.prepared_by = authz.uid()));
  if v_row.kind = 'refund' then
    perform internal.notify_billing(v_row.org_id, 'refund.completed', 'رُدّ إليك المتبقي من حملتك', 'The remainder of your campaign was returned to you', '/brand/billing');
  else
    perform internal.notify_billing(v_row.org_id, 'refund.carried', 'رُحّل المتبقي إلى رصيدك للحملة القادمة', 'The remainder was moved to your balance for the next campaign', '/brand/billing');
  end if;
end $$;

create function public.cmd_refund_cancel(p_refund uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.refunds := internal.refund_for_finance(p_refund);
  v_reason text := internal.required_reason(p_reason);
begin
  if v_row.status <> 'requested' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.refunds set status = 'cancelled', cancelled_by = authz.uid(), cancelled_at = now(), cancel_note = v_reason where id = p_refund;
  perform internal.audit_write('refund.cancelled', 'refunds', p_refund, jsonb_build_object('status', 'requested'), jsonb_build_object('status', 'cancelled', 'reason', v_reason));
end $$;

-- The people of a client who may see billing, and its owners.
create function internal.notify_billing(p_org uuid, p_kind text, p_title_ar text, p_title_en text, p_link text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title_ar, title_en, link)
  select m.user_id, p_kind, p_title_ar, p_title_en, p_link
    from public.memberships m join public.profiles p on p.id = m.user_id and p.status = 'active'
   where m.org_id = p_org and ('brand_owner' = any (m.roles) or (m.permissions ->> 'view_billing') = 'true')
     and m.user_id is distinct from auth.uid()
$$;

-- ── 3. Invoices (BR-6.24): not tax invoices, issued when a campaign is funded ─
alter table public.invoices add column vat_rate numeric(5, 2);

-- An issued invoice is never edited: a credit note answers it.
create function internal.invoice_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'invoices' then
    if old.status <> 'draft' then
      raise exception 'INVOICE_ISSUED' using detail = 'an issued invoice cannot be changed';
    end if;
  elsif (select i.status from public.invoices i where i.id = old.invoice_id) <> 'draft' then
    raise exception 'INVOICE_ISSUED' using detail = 'the lines of an issued invoice cannot be changed';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger invoices_guard before update or delete on public.invoices for each row execute function internal.invoice_guard();
create trigger invoice_lines_guard before update or delete on public.invoice_lines for each row execute function internal.invoice_guard();

create function internal.invoice_issue(p_campaign uuid, p_kind public.invoice_kind, p_lines jsonb, p_vat bigint, p_vat_base text, p_vat_rate numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_campaign public.campaigns;
  v_id uuid := gen_random_uuid();
  v_subtotal bigint := (select coalesce(sum((l ->> 'amount')::bigint), 0) from jsonb_array_elements(p_lines) l);
  v_number text;
begin
  select * into v_campaign from public.campaigns c where c.id = p_campaign;
  v_number := case when p_kind = 'credit_note' then 'CN-' else 'CM-' end
    || to_char(now() at time zone 'Asia/Riyadh', 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 6, '0');
  insert into public.invoices (id, org_id, campaign_id, number, kind, subtotal, vat, vat_base, vat_rate, total, status, issued_at, is_simulated)
  values (v_id, v_campaign.org_id, p_campaign, v_number, p_kind, v_subtotal, p_vat, nullif(p_vat_base, 'undecided'),
          case when p_vat_base <> 'undecided' then p_vat_rate end, v_subtotal + p_vat, 'paid', now(), internal.ledger_is_simulated());
  insert into public.invoice_lines (invoice_id, description_ar, description_en, amount)
  select v_id, l ->> 'ar', l ->> 'en', (l ->> 'amount')::bigint from jsonb_array_elements(p_lines) l;
  perform internal.audit_write('invoice.issued', 'invoices', v_id, null,
    jsonb_build_object('campaign_id', p_campaign, 'number', v_number, 'kind', p_kind, 'total', v_subtotal + p_vat));
  perform internal.notify_billing(v_campaign.org_id, 'invoice.issued',
    case when p_kind = 'credit_note' then 'صدر إشعار دائن: ' else 'صدرت فاتورة: ' end || v_number,
    case when p_kind = 'credit_note' then 'A credit note was issued: ' else 'An invoice was issued: ' end || v_number, '/brand/billing/' || v_id::text);
  return v_id;
end $$;

-- What a campaign did not spend, told in a document. VAT on that part, if any was charged on the
-- budget, waits for the accountant and is not computed.
create function internal.credit_note_issue(p_campaign uuid, p_amount bigint) returns uuid
language sql security definer set search_path = '' as $$
  select internal.invoice_issue(p_campaign, 'credit_note',
    jsonb_build_array(jsonb_build_object('ar', 'المتبقي من ميزانية المكافآت', 'en', 'Unspent rewards budget', 'amount', p_amount)), 0, 'undecided', 0)
$$;

create or replace function public.cmd_funding_confirm(p_campaign uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
  v_due jsonb;
  v_simulated boolean := internal.ledger_is_simulated();
  v_entries jsonb;
  v_txn uuid;
begin
  perform internal.require_agency_role('finance');
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if internal.campaign_funded_txn(p_campaign) is not null then
    return jsonb_build_object('funded', true, 'repeat', true);
  end if;
  if v_row.status <> 'approved' then
    perform internal.fail('INVALID_STATE');
  end if;
  v_due := internal.campaign_funding_due(p_campaign);
  if internal.ledger_balance_of('client_funding', v_row.org_id) < (v_due ->> 'total')::bigint then
    perform internal.fail('FUNDING_INSUFFICIENT');
  end if;

  v_entries := jsonb_build_array(
    jsonb_build_object('account_id', internal.ledger_account('client_funding', v_row.org_id), 'direction', 'debit', 'amount', (v_due ->> 'total')::bigint),
    jsonb_build_object('account_id', internal.ledger_account('campaign_budget', null, p_campaign), 'direction', 'credit', 'amount', (v_due ->> 'rewards')::bigint));
  if (v_due ->> 'fee')::bigint > 0 then
    v_entries := v_entries || jsonb_build_object('account_id', internal.ledger_account('agency_fees'), 'direction', 'credit', 'amount', (v_due ->> 'fee')::bigint);
  end if;
  if (v_due ->> 'vat')::bigint > 0 then
    v_entries := v_entries || jsonb_build_object('account_id', internal.ledger_account('vat_payable'), 'direction', 'credit', 'amount', (v_due ->> 'vat')::bigint);
  end if;
  v_txn := internal.ledger_post('campaign_funded', 'campaign_funded:' || p_campaign::text, v_entries, v_simulated,
                                authz.uid(), p_campaign, null, null, null, 'vat base: ' || (v_due ->> 'vat_base'));
  update public.funding_records
     set status = 'confirmed', confirmed_by = authz.uid(), confirmed_at = now()
   where campaign_id = p_campaign and status = 'pending';
  perform internal.invoice_issue(p_campaign, 'campaign', jsonb_build_array(
      jsonb_build_object('ar', 'ميزانية المكافآت', 'en', 'Rewards budget', 'amount', (v_due ->> 'rewards')::bigint),
      jsonb_build_object('ar', 'رسوم إدارة الحملة', 'en', 'Campaign management fee', 'amount', (v_due ->> 'fee')::bigint)),
    (v_due ->> 'vat')::bigint, v_due ->> 'vat_base', (v_due ->> 'vat_rate')::numeric);
  perform internal.audit_write('funding.confirmed', 'campaigns', p_campaign, null,
    v_due || jsonb_build_object('txn_id', v_txn, 'simulated', v_simulated));
  perform internal.notify_agency(array['campaign_manager']::public.member_role[], 'campaign.funded',
    'اكتمل تمويل الحملة: ' || v_row.code, 'Campaign funded: ' || v_row.code, internal.campaign_link('admin', p_campaign));
  return jsonb_build_object('funded', true, 'txn_id', v_txn) || v_due;
end $$;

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
    perform internal.credit_note_issue(p_campaign, v_left);
  end if;
  if v_row.status = 'completed' then
    perform internal.campaign_transition(p_campaign, 'settled');
  else
    perform internal.audit_write('campaign.settled', 'campaigns', p_campaign, null, jsonb_build_object('status', 'cancelled'));
  end if;
  update public.campaign_stats set remaining = 0, updated_at = now() where campaign_id = p_campaign;
  update public.campaigns set settled_at = now() where id = p_campaign;
  perform internal.notify_brand(v_row.org_id, 'campaign.settled',
    'صدر التقرير الختامي وسُوّيت الحملة مالياً: ' || v_row.code, 'Final report ready, campaign settled: ' || v_row.code, '/brand/reports/' || p_campaign::text);
  return jsonb_build_object('returned_to_client', v_left, 'txn_id', v_txn);
end $$;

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
      perform internal.credit_note_issue(v_clip.campaign_id, v_returned);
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

create function public.invoice_detail(p_invoice uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', i.id, 'number', i.number, 'kind', i.kind, 'subtotal', i.subtotal, 'vat', i.vat, 'vat_base', i.vat_base,
           'vat_rate', i.vat_rate, 'total', i.total, 'issued_at', i.issued_at, 'is_tax_invoice', i.is_tax_invoice, 'is_simulated', i.is_simulated,
           'client_ar', o.name_ar, 'client_en', o.name_en, 'cr_number', o.commercial_reg, 'vat_number', o.vat_number,
           'campaign_id', c.id, 'campaign_code', c.code, 'campaign_title_ar', c.title_ar, 'campaign_title_en', c.title_en,
           'lines', (select coalesce(jsonb_agg(jsonb_build_object('ar', l.description_ar, 'en', l.description_en, 'amount', l.amount) order by l.amount desc, l.id), '[]'::jsonb)
                       from public.invoice_lines l where l.invoice_id = i.id))
    from public.invoices i join public.organizations o on o.id = i.org_id left join public.campaigns c on c.id = i.campaign_id
   where i.id = p_invoice and i.status <> 'draft'
     and (authz.has_agency_role('finance') or i.org_id = any (authz.brand_orgs_with('view_billing')))
$$;

-- A client's money in one place: balances, invoices, payments and refunds.
create function public.client_billing(p_org uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'balance', internal.ledger_balance_of('client_funding', p_org),
           'refundable', internal.ledger_balance_of('client_refundable', p_org),
           'is_simulated', internal.ledger_is_simulated(),
           'invoices', coalesce((
             select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'kind', i.kind, 'total', i.total, 'issued_at', i.issued_at,
                      'campaign_code', c.code, 'campaign_title_ar', c.title_ar, 'campaign_title_en', c.title_en, 'is_simulated', i.is_simulated) order by i.issued_at desc, i.number desc)
               from public.invoices i left join public.campaigns c on c.id = i.campaign_id where i.org_id = p_org and i.status <> 'draft'), '[]'::jsonb),
           'payments', coalesce((
             select jsonb_agg(jsonb_build_object('id', f.id, 'amount', f.amount, 'status', f.status, 'created_at', f.created_at, 'reference', f.provider_ref,
                      'campaign_code', c.code, 'campaign_title_ar', c.title_ar, 'campaign_title_en', c.title_en, 'is_simulated', f.is_simulated) order by f.created_at desc, f.id)
               from public.funding_records f join public.campaigns c on c.id = f.campaign_id where c.org_id = p_org), '[]'::jsonb),
           'refunds', coalesce((
             select jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'amount', r.amount, 'status', r.status, 'created_at', r.created_at,
                      'completed_at', r.completed_at, 'reference', r.reference, 'is_simulated', r.is_simulated) order by r.created_at desc, r.id)
               from public.refunds r where r.org_id = p_org and r.status <> 'cancelled'), '[]'::jsonb))
   where p_org is not null and (authz.has_agency_role('finance') or p_org = any (authz.brand_orgs_with('view_billing')))
$$;

create function public.refunds_queue()
returns table (refund_id uuid, org_id uuid, client_ar text, client_en text, kind text, amount bigint, status text, reason text, reference text,
               created_at timestamptz, prepared_by_name text, prepared_by_me boolean, completed_at timestamptz, completed_by_name text,
               cancel_note text, dual_control boolean, is_simulated boolean)
language sql stable security definer set search_path = '' as $$
  select r.id, r.org_id, o.name_ar, o.name_en, r.kind, r.amount, r.status, r.reason, r.reference, r.created_at, p.full_name, r.prepared_by = authz.uid(),
         r.completed_at, d.full_name, r.cancel_note, internal.dual_control_on(), r.is_simulated
    from public.refunds r join public.organizations o on o.id = r.org_id
    join public.profiles p on p.id = r.prepared_by left join public.profiles d on d.id = r.completed_by
   where authz.has_agency_role('finance')
   order by r.status = 'requested' desc, r.created_at desc, r.id limit 200
$$;

create function public.clients_refundable()
returns table (org_id uuid, client_ar text, client_en text, refundable bigint, open_refund boolean, is_simulated boolean)
language sql stable security definer set search_path = '' as $$
  select o.id, o.name_ar, o.name_en, b.balance, exists (select 1 from public.refunds r where r.org_id = o.id and r.status = 'requested'), internal.ledger_is_simulated()
    from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id join public.organizations o on o.id = a.org_id
   where a.kind = 'client_refundable' and b.balance > 0 and authz.has_agency_role('finance')
   order by b.balance desc, o.id
$$;

-- ── 4. An accepted appeal the campaign could not pay (BR-7.7) ──────────────
-- The agency pays it, by the owner's decision, once, and only when the campaign is settled:
-- until then the engine itself pays from whatever returns to the budget.
alter table public.appeals
  add column owed_paid   bigint not null default 0 check (owed_paid >= 0),
  add column owed_txn_id uuid references public.ledger_transactions (id) on delete restrict,
  add column owed_paid_at timestamptz;

create function internal.appeal_due(p_appeal uuid) returns bigint
language plpgsql stable security definer set search_path = '' as $$
declare
  v_row public.appeals;
  v_clip public.clips;
  v_terms jsonb;
  v_room bigint;
  v_target bigint;
begin
  select * into v_row from public.appeals a where a.id = p_appeal;
  select * into v_clip from public.clips k where k.id = v_row.clip_id;
  if v_row.status <> 'overturned' or v_row.owed = 0 or v_row.owed_txn_id is not null or v_clip.status <> 'approved' then
    return 0;
  end if;
  v_terms := internal.reward_terms(v_clip.campaign_id, v_clip.terms_version);
  if v_terms is null then
    return 0;
  end if;
  v_room := internal.reward_room(v_clip.campaign_id, v_clip.clipper_id, v_clip.id, (v_terms ->> 'clipper_cap')::bigint)
    - (select coalesce(sum(a.owed_paid), 0) from public.appeals a join public.clips k on k.id = a.clip_id
        where k.campaign_id = v_clip.campaign_id and k.clipper_id = v_clip.clipper_id and k.id <> v_clip.id);
  v_target := internal.reward_target(v_terms, v_clip.approved_views, true, coalesce(internal.setting_json('min_views_mode') #>> '{}', 'threshold'), v_room);
  return greatest(least(v_row.owed, v_target
    - coalesce((select r.accrued - r.reversed from public.reward_accruals r where r.clip_id = v_clip.id), 0)
    - (select coalesce(sum(a.owed_paid), 0) from public.appeals a where a.clip_id = v_clip.id)), 0);
end $$;

create function public.cmd_appeal_pay_owed(p_appeal uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.appeals;
  v_clip public.clips;
  v_amount bigint;
  v_txn uuid;
  v_sim boolean := internal.ledger_is_simulated();
begin
  perform internal.require_agency_role('agency_owner');
  perform internal.require_recent_auth();
  select k.* into v_clip from public.clips k where k.id = (select a.clip_id from public.appeals a where a.id = p_appeal) for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  perform 1 from public.campaigns c where c.id = v_clip.campaign_id and c.settled_at is not null for no key update;
  if not found then
    perform internal.fail('INVALID_STATE');
  end if;
  select * into v_row from public.appeals a where a.id = p_appeal for update;
  if v_row.owed_txn_id is not null then
    return v_row.owed_paid;
  end if;
  if exists (select 1 from public.fraud_flags f where f.clip_id = v_clip.id and f.status = 'open') then
    perform internal.fail('FLAGS_OPEN');
  end if;
  v_amount := internal.appeal_due(p_appeal);
  if v_amount = 0 then
    perform internal.fail('NOTHING_DUE');
  end if;
  v_txn := internal.ledger_transfer('appeal_settled', 'appeal_settled:' || p_appeal::text,
    internal.ledger_account('adjustments'), internal.ledger_account('clipper_available', null, null, v_row.clipper_id),
    v_amount, v_sim, authz.uid(), v_clip.campaign_id, v_clip.id, null, null, 'accepted appeal after settlement');
  update public.appeals set owed_paid = v_amount, owed_txn_id = v_txn, owed_paid_at = now() where id = p_appeal;
  perform internal.reward_stats_refresh(null, v_row.clipper_id);
  perform internal.audit_write('appeal.owed_paid', 'appeals', p_appeal, jsonb_build_object('owed', v_row.owed),
    jsonb_build_object('clip_id', v_clip.id, 'amount', v_amount, 'simulated', v_sim));
  perform internal.notify(v_row.clipper_id, 'appeal.paid', 'أضيفت إلى رصيدك مكافأة مقطع قُبل اعتراضك عليه', 'The reward of a clip you appealed was added to your balance', '/clipper/earnings');
  return v_amount;
end $$;

drop function public.appeals_queue(text);
create function public.appeals_queue(p_show text default 'open')
returns table (
  appeal_id uuid, status public.appeal_status, body text, created_at timestamptz,
  clip_id uuid, clip_status public.clip_status, platform public.platform_t, url text, handle text, clipper_name text,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text, campaign_settled boolean,
  against text, reason_code text, reason_label_ar text, reason_label_en text, decision_note_original text, decided_at_original timestamptz, decided_by_original text,
  can_decide boolean, own_decision boolean, decided_at timestamptz, decided_by_name text, decision_note text, owed bigint, owed_paid bigint, owed_due bigint, is_simulated boolean
)
language sql stable security definer set search_path = '' as $$
  select a.id, a.status, a.body, a.created_at, k.id, k.status, k.platform, k.url, s.handle, p.display_name,
         c.id, c.code, c.title_ar, c.title_en, c.settled_at is not null,
         case when exists (select 1 from public.reward_reversals v where v.clip_id = k.id and v.reversed_by = r.reviewer_id and v.note = r.note) then 'reversed' else 'rejected' end,
         r.reason_code, x.label_ar, x.label_en, r.note, r.at, w.full_name,
         a.status = 'open' and authz.has_agency_role('campaign_manager') and not o.own, o.own,
         a.decided_at, d.full_name, a.decision_note, a.owed, a.owed_paid,
         case when c.settled_at is not null and authz.is_owner() then internal.appeal_due(a.id) else 0 end, internal.ledger_is_simulated()
    from public.appeals a
    join public.clips k on k.id = a.clip_id
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = a.clipper_id
    join public.social_accounts s on s.id = k.social_account_id
    left join public.clip_reviews r on r.id = a.review_id
    left join public.rejection_reasons x on x.code = r.reason_code
    left join public.profiles w on w.id = r.reviewer_id
    left join public.profiles d on d.id = a.decided_by
   cross join lateral (select internal.appeal_decided_before(k.id, a.review_id, authz.uid()) as own) o
   where authz.has_agency_role('campaign_manager', 'reviewer', 'community')
     and case p_show when 'open' then a.status = 'open' when 'decided' then a.status in ('upheld', 'overturned')
                     when 'withdrawn' then a.status = 'withdrawn' when 'all' then true else false end
   order by case when p_show = 'open' then a.created_at end, a.created_at desc, a.id
$$;

-- ── 5. The owner's correction ──────────────────────────────────────────────
-- One side is always `adjustments`. Accounts that something else must equal — a campaign's
-- budget, what is held, what is being withdrawn or was paid — are not open to it.
create function internal.adjustable(p_kind public.account_kind) returns boolean
language sql immutable set search_path = '' as $$
  select p_kind in ('client_funding', 'client_refundable', 'clipper_available', 'agency_fees', 'vat_payable')
$$;

create function public.adjustable_accounts()
returns table (account_id uuid, kind public.account_kind, owner_ar text, owner_en text, balance bigint)
language sql stable security definer set search_path = '' as $$
  select a.id, a.kind, coalesce(o.name_ar, k.display_name), coalesce(o.name_en, o.name_ar, k.display_name), b.balance
    from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
    left join public.organizations o on o.id = a.org_id left join public.clipper_profiles k on k.user_id = a.clipper_id
   where authz.is_owner() and internal.adjustable(a.kind)
   order by a.kind, 3, a.id limit 1000
$$;

create function public.cmd_ledger_adjust(p_account uuid, p_add boolean, p_amount bigint, p_reason text, p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_account public.ledger_accounts;
  v_other uuid;
  v_reason text;
  v_txn uuid;
  v_known boolean;
  v_sim boolean := internal.ledger_is_simulated();
begin
  perform internal.require_agency_role('agency_owner');
  perform internal.require_recent_auth();
  perform internal.require_key(p_idempotency_key);
  v_reason := internal.required_reason(p_reason);
  perform internal.clean_amount(p_amount, true);
  if p_add is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  select * into v_account from public.ledger_accounts a where a.id = p_account;
  if not found or not internal.adjustable(v_account.kind) then
    perform internal.fail('NOT_FOUND');
  end if;
  v_other := internal.ledger_account('adjustments');
  perform 1 from public.ledger_balances b where b.account_id = p_account for update;
  -- Looked up with the balance held, so that a second equal press sees the first one's entry.
  select t.id into v_txn from public.ledger_transactions t where t.idempotency_key = 'adjust:' || p_idempotency_key;
  if v_txn is null and not p_add and (select b.balance from public.ledger_balances b where b.account_id = p_account) < p_amount then
    perform internal.fail('BALANCE_INSUFFICIENT');
  end if;
  v_known := v_txn is not null;
  v_txn := internal.ledger_transfer('manual_adjustment', 'adjust:' || p_idempotency_key, case when p_add then v_other else p_account end,
    case when p_add then p_account else v_other end, p_amount, v_sim, authz.uid(), null, null, null, null, v_reason);
  if v_known then
    return v_txn;
  end if;
  perform internal.audit_write('ledger.adjusted', 'ledger_transactions', v_txn, null,
    jsonb_build_object('account_kind', v_account.kind, 'added', p_add, 'amount', p_amount, 'reason', v_reason, 'simulated', v_sim));
  if v_account.clipper_id is not null then
    perform internal.reward_stats_refresh(null, v_account.clipper_id);
    perform internal.notify(v_account.clipper_id, 'balance.adjusted', 'عدّلت الإدارة رصيدك. راسلنا إن أردت التفاصيل.', 'The agency adjusted your balance. Write to us for the details.', '/clipper/earnings');
  end if;
  return v_txn;
end $$;

-- ── 6. The ledger's pages ──────────────────────────────────────────────────
create function public.ledger_list(p_kind public.txn_kind default null, p_campaign uuid default null, p_from timestamptz default null, p_to timestamptz default null, p_page int default 1)
returns table (txn_id uuid, kind public.txn_kind, created_at timestamptz, amount bigint, memo text, actor_name text, campaign_id uuid, campaign_code text, clip_id uuid,
               is_simulated boolean, entries jsonb, total bigint)
language sql stable security definer set search_path = '' as $$
  select t.id, t.kind, t.created_at, (select coalesce(sum(e.amount), 0)::bigint from public.ledger_entries e where e.txn_id = t.id and e.direction = 'debit'),
         t.memo, p.full_name, t.campaign_id, c.code, t.clip_id, t.is_simulated,
         (select jsonb_agg(jsonb_build_object('account', a.kind, 'owner_ar', coalesce(o.name_ar, k.display_name, g.code), 'owner_en', coalesce(o.name_en, o.name_ar, k.display_name, g.code),
                   'direction', e.direction, 'amount', e.amount) order by e.direction, a.kind, e.id)
            from public.ledger_entries e join public.ledger_accounts a on a.id = e.account_id
            left join public.organizations o on o.id = a.org_id left join public.clipper_profiles k on k.user_id = a.clipper_id
            left join public.campaigns g on g.id = a.campaign_id
           where e.txn_id = t.id), t.total
    from (select x.*, count(*) over () as total from public.ledger_transactions x
           where authz.has_agency_role('finance') and (p_kind is null or x.kind = p_kind) and (p_campaign is null or x.campaign_id = p_campaign)
             and (p_from is null or x.created_at >= p_from) and (p_to is null or x.created_at < p_to)
           order by x.created_at desc, x.id limit 50 offset greatest(coalesce(p_page, 1) - 1, 0)::bigint * 50) t
    left join public.profiles p on p.id = t.actor_id left join public.campaigns c on c.id = t.campaign_id
   order by t.created_at desc, t.id
$$;

-- One item for each entry, for the accountant's own tools: a single value, so that the API's
-- limit on rows can never cut a file short unseen. Taking a copy out is written down.
create function public.cmd_ledger_export(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_rows jsonb;
begin
  perform internal.require_agency_role('finance');
  if p_from is null or p_to is null or p_from >= p_to or p_to - p_from > interval '400 days' then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  perform internal.audit_write('ledger.exported', 'ledger_transactions', null, null, jsonb_build_object('from', p_from, 'to', p_to));
  select coalesce(jsonb_agg(jsonb_build_object('created_at', t.created_at, 'txn_id', t.id, 'kind', t.kind, 'account', a.kind,
                    'owner_name', coalesce(o.name_ar, k.display_name, g.code), 'direction', e.direction, 'amount', e.amount, 'campaign_code', c.code,
                    'memo', t.memo, 'is_simulated', t.is_simulated) order by t.created_at, t.id, e.direction, a.kind, e.id), '[]'::jsonb)
    into v_rows
    from public.ledger_transactions t join public.ledger_entries e on e.txn_id = t.id join public.ledger_accounts a on a.id = e.account_id
    left join public.organizations o on o.id = a.org_id left join public.clipper_profiles k on k.user_id = a.clipper_id
    left join public.campaigns g on g.id = a.campaign_id left join public.campaigns c on c.id = t.campaign_id
   where t.created_at >= p_from and t.created_at < p_to;
  return v_rows;
end $$;

-- ── 7. Reconciliation (BR-6.16) ────────────────────────────────────────────
-- What left a campaign's budget for clippers, read from the ledger's entries alone:
-- funded − returned to the client − still in the budget − reserved.
create function internal.campaign_returned(p_campaign uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(e.amount), 0)::bigint from public.ledger_transactions t join public.ledger_entries e on e.txn_id = t.id and e.direction = 'debit'
   where t.campaign_id = p_campaign and t.kind = 'campaign_settled'
$$;
create function internal.campaign_ledger_spent(p_campaign uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select (select coalesce(sum(e.amount), 0)::bigint from public.ledger_transactions t join public.ledger_entries e on e.txn_id = t.id and e.direction = 'credit'
            join public.ledger_accounts a on a.id = e.account_id and a.kind = 'campaign_budget'
           where t.campaign_id = p_campaign and t.kind = 'campaign_funded')
         - internal.campaign_returned(p_campaign)
         - internal.ledger_balance_of('campaign_budget', null, p_campaign) - internal.ledger_balance_of('campaign_reserved', null, p_campaign)
$$;

-- The ledger against itself (0005), then against the records that say what it should hold.
create function internal.ledger_checks() returns table (problem text, ref uuid, expected bigint, actual bigint)
language sql stable security definer set search_path = '' as $$
  select * from internal.ledger_reconcile()
  union all
  select 'WITHDRAWING_MISMATCH', a.clipper_id, w.open, b.balance
    from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
   cross join lateral (select coalesce(sum(x.amount), 0)::bigint as open from public.withdrawals x where x.clipper_id = a.clipper_id and x.status in ('requested', 'approved')) w
   where a.kind = 'clipper_withdrawing' and b.balance <> w.open
  union all
  select 'PENDING_MISMATCH', a.clipper_id, h.held, b.balance
    from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
   cross join lateral (select coalesce(sum(x.amount), 0)::bigint as held from public.reward_holds x where x.clipper_id = a.clipper_id and x.status = 'held') h
   where a.kind = 'clipper_pending' and b.balance <> h.held
  union all
  select 'PAID_MISMATCH', null::uuid, p.paid, c.balance
    from (select coalesce(sum(x.amount), 0)::bigint as paid from public.withdrawals x where x.status = 'paid') p,
         (select coalesce(sum(b.balance), 0)::bigint as balance from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id where a.kind = 'payout_clearing') c
   where p.paid <> c.balance
  union all
  select 'SPENT_MISMATCH', c.id, r.spent, m.spent
    from public.campaigns c
   cross join lateral (select internal.campaign_ledger_spent(c.id) as spent) m
   cross join lateral (select coalesce(sum(x.accrued - x.reversed), 0)::bigint as spent from public.reward_accruals x join public.clips k on k.id = x.clip_id where k.campaign_id = c.id) r
   where m.spent <> r.spent
$$;

create table public.reconciliation_runs (
  id       bigint generated always as identity primary key,
  at       timestamptz not null default clock_timestamp(),
  problems jsonb not null default '[]'::jsonb,
  ok       boolean generated always as (problems = '[]'::jsonb) stored,
  run_by   uuid references public.profiles (id)
);
create index reconciliation_runs_at on public.reconciliation_runs (at desc);
alter table public.reconciliation_runs enable row level security;
alter table public.reconciliation_runs force row level security;
revoke all on public.reconciliation_runs from public, anon, authenticated;

create function internal.reconciliation_run() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_problems jsonb;
  v_last jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('problem', x.problem, 'ref', x.ref, 'expected', x.expected, 'actual', x.actual) order by x.problem, x.ref), '[]'::jsonb)
    into v_problems from (select * from internal.ledger_checks() limit 200) x;
  select r.problems into v_last from public.reconciliation_runs r order by r.at desc, r.id desc limit 1;
  insert into public.reconciliation_runs (problems, run_by) values (v_problems, auth.uid());
  -- Told once for each new finding, not every hour the same one stands.
  if v_problems <> '[]'::jsonb and v_problems is distinct from v_last then
    perform internal.notify_agency(array['finance']::public.member_role[], 'ledger.mismatch', 'فحص الدفتر وجد فرقاً يحتاج مراجعتك', 'The ledger check found a difference that needs you', '/admin/ledger');
  end if;
  delete from public.reconciliation_runs r where r.ok and r.at < now() - interval '90 days';
  return v_problems = '[]'::jsonb;
end $$;

create function public.cmd_reconcile() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform internal.require_agency_role('finance');
  return internal.reconciliation_run();
end $$;

-- For a host without pg_cron: at most once an hour, whoever calls it.
create function public.cmd_run_reconciliation() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not pg_try_advisory_xact_lock(hashtextextended('reconciliation', 0)) or exists (select 1 from public.reconciliation_runs r where r.at > now() - interval '1 hour') then
    return null;
  end if;
  return internal.reconciliation_run();
end $$;

do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron')
     and current_database() = coalesce(nullif(current_setting('cron.database_name', true), ''), 'postgres') then
    create extension if not exists pg_cron;
    perform cron.schedule('clipmode-reconciliation', '17 * * * *', 'select public.cmd_run_reconciliation()');
  end if;
exception when others then
  raise notice 'pg_cron is not usable here (%); cmd_run_reconciliation() must be called by another scheduler', sqlerrm;
end $$;

create function public.ledger_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'is_simulated', internal.ledger_is_simulated(),
           'balances', (select coalesce(jsonb_object_agg(x.kind, x.total), '{}'::jsonb)
                          from (select a.kind, sum(b.balance) as total from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id group by a.kind) x),
           'transactions', (select count(*) from public.ledger_transactions),
           'last_run', (select jsonb_build_object('at', r.at, 'ok', r.ok, 'problems', r.problems) from public.reconciliation_runs r order by r.at desc, r.id desc limit 1))
   where authz.has_agency_role('finance')
$$;

-- ── 8. Reports ─────────────────────────────────────────────────────────────
-- Everyone who may open the campaign reads its results; fee, VAT and payments only with billing.
create function public.campaign_report(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c public.campaigns;
  v_agency boolean := authz.has_agency_role('finance', 'campaign_manager');
  v_figure jsonb;
  v_spent bigint;
  v_returned bigint;
begin
  select * into c from public.campaigns x where x.id = p_campaign;
  if not found or authz.uid() is null or not (v_agency or authz.brand_campaign(p_campaign))
     or internal.campaign_funded_txn(p_campaign) is null then
    return null;
  end if;
  v_figure := internal.views_figure(array[p_campaign]);
  select coalesce(sum(r.accrued - r.reversed), 0) into v_spent from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.campaign_id = p_campaign;
  v_returned := internal.campaign_returned(p_campaign);
  return jsonb_build_object(
    'id', c.id, 'code', c.code, 'title_ar', c.title_ar, 'title_en', c.title_en, 'status', c.status, 'org_id', c.org_id,
    'client_ar', (select o.name_ar from public.organizations o where o.id = c.org_id), 'client_en', (select o.name_en from public.organizations o where o.id = c.org_id),
    'starts_at', c.starts_at, 'ends_at', c.ends_at, 'settled_at', c.settled_at, 'made_at', now(), 'is_simulated', internal.ledger_is_simulated(),
    'pricing', jsonb_build_object('model', c.pricing_model, 'rate_per_1000', c.rate_per_1000, 'fixed_reward', c.fixed_reward),
    'money', jsonb_build_object('budget', c.rewards_budget, 'spent', v_spent, 'reserved', internal.ledger_balance_of('campaign_reserved', null, p_campaign),
       'remaining', internal.ledger_balance_of('campaign_budget', null, p_campaign), 'returned', v_returned),
    'billing', case when internal.can_see_funding(p_campaign) then (
       select jsonb_build_object('fee', coalesce(sum(e.amount) filter (where a.kind = 'agency_fees'), 0), 'vat', coalesce(sum(e.amount) filter (where a.kind = 'vat_payable'), 0),
                'total', coalesce(sum(e.amount) filter (where e.direction = 'debit'), 0))
         from public.ledger_entries e join public.ledger_accounts a on a.id = e.account_id where e.txn_id = internal.campaign_funded_txn(p_campaign)) end,
    'views', v_figure, 'cost_per_1000', internal.effective_cpm(v_spent, (v_figure ->> 'views')::bigint),
    'clips', (select jsonb_build_object('submitted', count(*), 'approved', count(*) filter (where k.status in ('approved', 'suspended')),
                 'rejected', count(*) filter (where k.status = 'rejected'), 'reversed', count(*) filter (where k.status = 'reversed'),
                 'clippers', count(distinct k.clipper_id) filter (where k.status in ('approved', 'suspended'))) from public.clips k where k.campaign_id = p_campaign),
    'platforms', coalesce((select jsonb_agg(jsonb_build_object('platform', p.platform, 'figure', internal.views_figure(array[p_campaign], null, p.platform)) order by p.platform)
       from (select distinct k.platform from public.clips k where k.campaign_id = p_campaign and k.status in ('approved', 'suspended')) p), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('clip_id', t.id, 'platform', t.platform, 'url', t.url, 'handle', t.handle, 'submitted_at', t.submitted_at,
                 'figure', internal.clip_figure(t.id), 'reward', t.reward) order by t.approved_views desc, t.id)
       from (select k.id, k.platform, k.url, k.submitted_at, k.approved_views, a.handle, coalesce(r.accrued - r.reversed, 0) as reward
               from public.clips k join public.social_accounts a on a.id = k.social_account_id left join public.reward_accruals r on r.clip_id = k.id
              where k.campaign_id = p_campaign and k.status in ('approved', 'suspended') order by k.approved_views desc, k.id limit 500) t), '[]'::jsonb),
    -- The agency's check that this report and the ledger tell one story.
    'ledger', case when v_agency then jsonb_build_object('spent', internal.campaign_ledger_spent(p_campaign), 'matches', internal.campaign_ledger_spent(p_campaign) = v_spent) end);
end $$;

create function public.campaign_reports_list(p_org uuid default null)
returns table (campaign_id uuid, code text, title_ar text, title_en text, client_ar text, client_en text, status public.campaign_status, ends_at timestamptz, settled_at timestamptz,
               budget bigint, spent bigint, figure jsonb, is_simulated boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.code, c.title_ar, c.title_en, o.name_ar, o.name_en, c.status, c.ends_at, c.settled_at, c.rewards_budget, coalesce(s.spent, 0),
         internal.views_figure(array[c.id]), internal.ledger_is_simulated()
    from public.campaigns c join public.organizations o on o.id = c.org_id left join public.campaign_stats s on s.campaign_id = c.id
   where (p_org is null or c.org_id = p_org)
     and (authz.has_agency_role('finance', 'campaign_manager') or c.org_id = any (authz.brand_orgs()))
     and internal.campaign_funded_txn(c.id) is not null
   order by c.settled_at is null desc, coalesce(c.settled_at, c.ends_at) desc nulls last, c.id
   limit 300
$$;

-- What moved between two moments, from the ledger alone. A correction counts against what it corrects.
create function public.finance_summary(p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'received', coalesce(sum(x.amount) filter (where x.kind = 'funding_recorded' and x.account = 'client_funding'), 0) - coalesce(sum(x.amount) filter (where x.kind = 'funding_voided' and x.account = 'client_funding'), 0),
           'fees', coalesce(sum(case x.direction when 'credit' then x.amount else -x.amount end) filter (where x.account = 'agency_fees'), 0),
           'vat', coalesce(sum(case x.direction when 'credit' then x.amount else -x.amount end) filter (where x.account = 'vat_payable'), 0),
           'rewards', coalesce(sum(x.amount) filter (where x.kind = 'reward_accrued' and x.account = 'clipper_pending'), 0),
           'reversed', coalesce(sum(x.amount) filter (where x.kind = 'reward_reversed' and x.direction = 'debit'), 0),
           'paid', coalesce(sum(x.amount) filter (where x.kind = 'withdrawal_paid' and x.account = 'payout_clearing'), 0),
           'refunded', coalesce(sum(x.amount) filter (where x.kind = 'refund_paid' and x.account = 'external'), 0),
           'is_simulated', internal.ledger_is_simulated())
    from (select t.kind, a.kind as account, e.direction, e.amount
            from public.ledger_transactions t join public.ledger_entries e on e.txn_id = t.id join public.ledger_accounts a on a.id = e.account_id
           where t.created_at >= p_from and t.created_at < p_to) x
  having authz.has_agency_role('finance')
$$;

-- ── 9. The operations room gains the money queues ──────────────────────────
create or replace function public.operations_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_manager boolean := authz.has_agency_role('campaign_manager');
  v_reviewer boolean := authz.has_agency_role('reviewer');
  v_community boolean := authz.has_agency_role('community');
  v_finance boolean := authz.has_agency_role('finance');
  q jsonb := '[]'::jsonb;
begin
  if authz.uid() is null or not authz.is_agency() then
    return null;
  end if;
  if v_reviewer or v_manager then
    q := q || (select jsonb_build_object('queue', 'clips', 'count', count(*), 'since', min(coalesce(k.resubmitted_at, k.submitted_at)))
                 from public.clips k where k.status = any (internal.clip_show_statuses('waiting')));
  end if;
  if v_reviewer then
    q := q || (select jsonb_build_object('queue', 'readings', 'count', count(*), 'since', min(s.created_at))
                 from public.view_snapshots s where s.status = 'recorded');
  end if;
  if v_reviewer or v_community then
    q := q || (select jsonb_build_object('queue', 'accounts', 'count', count(*), 'since', min(a.check_requested_at))
                 from public.social_accounts a where a.verification = 'unverified' and a.check_requested_at is not null);
  end if;
  if v_manager or v_reviewer then
    q := q || (select jsonb_build_object('queue', 'flags', 'count', count(*), 'since', min(f.created_at))
                 from public.fraud_flags f where f.status = 'open');
  end if;
  if v_manager then
    q := q || (select jsonb_build_object('queue', 'appeals', 'count', count(*), 'since', min(a.created_at))
                 from public.appeals a where a.status = 'open')
           || (select jsonb_build_object('queue', 'campaigns', 'count', count(*), 'since',
                        min((select max(e.at) from public.campaign_state_events e where e.campaign_id = c.id and e.to_status = 'in_review')))
                 from public.campaigns c where c.status = 'in_review')
           || (select jsonb_build_object('queue', 'pauses', 'count', count(*), 'since', min(c.pause_requested_at))
                 from public.campaigns c where c.pause_requested_at is not null and c.status = 'active');
  end if;
  if v_manager or v_finance then
    q := q || (select jsonb_build_object('queue', 'funding', 'count', count(*), 'since',
                        min((select max(e.at) from public.campaign_state_events e where e.campaign_id = c.id and e.to_status = 'approved')))
                 from public.campaigns c
                where c.status = 'approved' and internal.campaign_funded_txn(c.id) is null);
  end if;
  if v_finance then
    q := q || (select jsonb_build_object('queue', 'withdrawals', 'count', count(*), 'since', min(w.created_at))
                 from public.withdrawals w where w.status in ('requested', 'approved'))
           || (select jsonb_build_object('queue', 'methods', 'count', count(*), 'since', min(m.created_at))
                 from public.payout_methods m where m.archived_at is null and not m.verified)
           || (select jsonb_build_object('queue', 'refunds', 'count', count(*), 'since', min(r.created_at))
                 from public.refunds r where r.status = 'requested');
  end if;
  if v_community or v_manager then
    q := q || (select jsonb_build_object('queue', 'applications', 'count', count(*), 'since', min(a.created_at))
                 from public.clipper_applications a where a.status = 'pending')
           || (select jsonb_build_object('queue', 'requests', 'count', count(*), 'since', min(i.created_at))
                 from public.inquiries i where i.status = 'new');
  end if;
  return jsonb_build_object(
    'queues', q,
    -- Clips received on each of the last fourteen days, in the agency's own time.
    'daily', case when v_reviewer or v_manager then (
      select jsonb_agg(jsonb_build_object('day', d.day, 'clips', (
               select count(*) from public.clips k
                where k.submitted_at >= (d.day::timestamp at time zone 'Asia/Riyadh')
                  and k.submitted_at < ((d.day + 1)::timestamp at time zone 'Asia/Riyadh'))) order by d.day)
        from (select ((now() at time zone 'Asia/Riyadh')::date - n) as day from generate_series(0, 13) n) d) end,
    'running', case when v_manager or v_finance then coalesce((
      select jsonb_agg(x.item order by x.ends_at, x.id) from (
        select jsonb_build_object('id', c.id, 'code', c.code, 'title_ar', c.title_ar, 'title_en', c.title_en,
                 'client_ar', o.name_ar, 'client_en', o.name_en, 'status', c.status, 'ends_at', c.ends_at, 'manager_name', m.full_name,
                 'budget', c.rewards_budget, 'spent', coalesce(s.spent, 0), 'reserved', coalesce(s.reserved, 0),
                 'remaining', coalesce(s.remaining, 0), 'is_simulated', internal.ledger_is_simulated()) as item, c.ends_at, c.id
          from public.campaigns c join public.organizations o on o.id = c.org_id
          left join public.campaign_stats s on s.campaign_id = c.id
          left join public.profiles m on m.id = c.managed_by
         where c.status in ('active', 'paused') order by c.ends_at, c.id limit 8) x), '[]'::jsonb) end);
end $$;

-- ── 10. Who may call what ──────────────────────────────────────────────────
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
  public.clip_reward_detail(uuid),
  -- results and appeals
  public.clip_figures(text, uuid[]),
  public.clipper_overview(),
  public.clipper_rewards(text),
  public.clipper_clip_results(uuid),
  public.brand_performance(uuid, uuid),
  public.cmd_appeal_open(uuid, text),
  public.cmd_appeal_withdraw(uuid),
  public.cmd_appeal_decide(uuid, text, text),
  public.appeals_queue(text),
  -- administration
  public.cmd_setting_update(text, jsonb),
  public.settings_list(),
  public.audit_entries(text, uuid, uuid, timestamptz, timestamptz, bigint),
  public.cmd_clipper_ban(uuid, text),
  public.cmd_clipper_unban(uuid, text),
  public.clipper_file(uuid),
  public.operations_overview(),
  public.campaign_managers(),
  public.cmd_campaign_assign_manager(uuid, uuid),
  -- payouts and the books
  public.cmd_payout_method_add(text),
  public.cmd_payout_method_decide(uuid, boolean, text),
  public.cmd_withdrawal_request(bigint, uuid, text),
  public.cmd_withdrawal_approve(uuid),
  public.cmd_withdrawal_pay(uuid, text),
  public.cmd_withdrawal_reject(uuid, text),
  public.cmd_withdrawal_cancel(uuid),
  public.clipper_withdrawals(),
  public.withdrawals_queue(text),
  public.payout_methods_queue(),
  public.cmd_funding_void(uuid, text),
  public.cmd_refund_request(uuid, text, bigint, text, text),
  public.cmd_refund_complete(uuid, text),
  public.cmd_refund_cancel(uuid, text),
  public.refunds_queue(),
  public.clients_refundable(),
  public.invoice_detail(uuid),
  public.client_billing(uuid),
  public.cmd_appeal_pay_owed(uuid),
  public.adjustable_accounts(),
  public.cmd_ledger_adjust(uuid, boolean, bigint, text, text),
  public.ledger_list(public.txn_kind, uuid, timestamptz, timestamptz, int),
  public.cmd_ledger_export(timestamptz, timestamptz),
  public.cmd_reconcile(),
  public.ledger_overview(),
  public.campaign_report(uuid),
  public.campaign_reports_list(uuid),
  public.finance_summary(timestamptz, timestamptz)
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
  public.cmd_run_due_rewards(),
  public.expired_proofs(),
  public.cmd_proof_removed(uuid),
  public.cmd_run_reconciliation()
to service_role;

