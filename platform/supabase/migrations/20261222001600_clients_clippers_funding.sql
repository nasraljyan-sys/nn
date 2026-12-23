-- Clip Mode · 0016 · Clients, clipper decisions, and funding a campaign.
--
-- Funding is here, ahead of the ledger module, because a campaign cannot become active
-- without it (BR-2.4). Only the two steps that activation needs are built: recording money
-- received and allocating it to the campaign. Invoices, refunds and reports come later.
-- Nothing here moves real money: while `ledger_mode` is 'simulated' only the simulated
-- method is accepted, and every entry is flagged as simulated (D7, BR-6.17).

-- ── Clients (brand organisations) ──────────────────────────────────────────
create function internal.clean_email(p_value text) returns extensions.citext
language plpgsql immutable set search_path = '' as $$
declare
  v text := lower(nullif(btrim(coalesce(p_value, '')), ''));
begin
  if v is not null and (v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v) > 254) then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  return v::extensions.citext;
end $$;

-- The agency opens a client account, to run campaigns on its behalf (D3). The client's
-- own people are invited afterwards with cmd_invite_member.
create function public.cmd_client_create(
  p_name_ar text, p_name_en text, p_commercial_reg text, p_vat_number text, p_billing_email text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if not authz.is_agency() then
    perform internal.fail('NOT_FOUND');
  end if;
  if not authz.has_agency_role('campaign_manager') then
    perform internal.fail('FORBIDDEN');
  end if;
  insert into public.organizations (type, name_ar, name_en, commercial_reg, vat_number, billing_email)
  values ('brand', internal.clean_name(p_name_ar, 160), internal.clean_text(p_name_en, 160),
          internal.clean_text(p_commercial_reg, 40), internal.clean_text(p_vat_number, 40), internal.clean_email(p_billing_email))
  returning id into v_id;
  perform internal.audit_write('client.created', 'organizations', v_id, null, jsonb_build_object('name_ar', btrim(p_name_ar)));
  return v_id;
end $$;

-- Details are edited by the campaign manager or by the client's own owner.
create function public.cmd_client_update(
  p_org_id uuid, p_name_ar text, p_name_en text, p_commercial_reg text, p_vat_number text, p_billing_email text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_before public.organizations;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_before from public.organizations o
   where o.id = p_org_id and o.type = 'brand' and (authz.is_agency() or o.id = any (authz.brand_orgs()))
     for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if not (authz.has_agency_role('campaign_manager') or authz.is_brand_owner(p_org_id)) then
    perform internal.fail('FORBIDDEN');
  end if;
  update public.organizations
     set name_ar = internal.clean_name(p_name_ar, 160),
         name_en = internal.clean_text(p_name_en, 160),
         commercial_reg = internal.clean_text(p_commercial_reg, 40),
         vat_number = internal.clean_text(p_vat_number, 40),
         billing_email = internal.clean_email(p_billing_email)
   where id = p_org_id;
  perform internal.audit_write('client.updated', 'organizations', p_org_id,
    jsonb_build_object('name_ar', v_before.name_ar, 'name_en', v_before.name_en, 'commercial_reg', v_before.commercial_reg,
                       'vat_number', v_before.vat_number, 'billing_email', v_before.billing_email),
    jsonb_build_object('name_ar', btrim(p_name_ar)));
end $$;

-- Suspending a client closes its dashboard to all its members; nothing is deleted.
create function public.cmd_client_set_status(p_org_id uuid, p_status public.org_status, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_before public.org_status;
  v_reason text := internal.clean_text(p_reason, 1000);
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if not authz.is_agency() then
    perform internal.fail('NOT_FOUND');
  end if;
  if not authz.has_agency_role('campaign_manager') then
    perform internal.fail('FORBIDDEN');
  end if;
  select o.status into v_before from public.organizations o where o.id = p_org_id and o.type = 'brand' for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_status is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if p_status = 'suspended' and (v_reason is null or length(v_reason) < 3) then
    perform internal.fail('REASON_REQUIRED');
  end if;
  update public.organizations set status = p_status where id = p_org_id;
  perform internal.audit_write('client.' || p_status::text, 'organizations', p_org_id,
    jsonb_build_object('status', v_before), jsonb_build_object('status', p_status, 'reason', v_reason));
end $$;

-- ── Clippers (BR-8.1, BR-8.4) ──────────────────────────────────────────────
-- The people who decide on applications also read them.
drop policy clipper_applications_read on public.clipper_applications;
create policy clipper_applications_read on public.clipper_applications for select to authenticated using (
  user_id = (select authz.uid())
  or (select authz.has_agency_role('community', 'campaign_manager'))
);

create function internal.require_agency_role(variadic p_roles public.member_role[]) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if not authz.is_agency() then
    perform internal.fail('NOT_FOUND');
  end if;
  if not (authz.agency_roles() && (p_roles || 'agency_owner'::public.member_role)) then
    perform internal.fail('FORBIDDEN');
  end if;
end $$;

-- BR-8.1: no campaigns before approval. A rejection needs a written note, and the person
-- may apply again.
create function public.cmd_clipper_decide_application(p_application uuid, p_decision text, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_app public.clipper_applications;
  v_note text := internal.clean_text(p_note, 1000);
begin
  perform internal.require_agency_role('community', 'campaign_manager');
  select * into v_app from public.clipper_applications a where a.id = p_application for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if v_app.status <> 'pending' then
    perform internal.fail('ALREADY_DECIDED');
  end if;
  if p_decision = 'rejected' and (v_note is null or length(v_note) < 3) then
    perform internal.fail('REASON_REQUIRED');
  end if;
  update public.clipper_applications
     set status = p_decision::public.application_status, decided_by = authz.uid(), decided_at = now(), decision_note = v_note
   where id = p_application;
  if p_decision = 'approved' then
    update public.clipper_profiles
       set status = 'approved', approved_by = authz.uid(), approved_at = now()
     where user_id = v_app.user_id and status = 'applied';
  end if;
  perform internal.audit_write('clipper.application_' || p_decision, 'clipper_applications', p_application, null,
    jsonb_build_object('clipper_id', v_app.user_id, 'note', v_note));
  perform internal.notify(v_app.user_id, 'clipper.application_' || p_decision,
    case p_decision when 'approved' then 'قُبل طلب انضمامك' else 'لم يُقبل طلب انضمامك' end,
    case p_decision when 'approved' then 'Your application was approved' else 'Your application was not approved' end,
    case p_decision when 'approved' then '/clipper/campaigns' else '/clipper/application' end);
end $$;

-- BR-8.4: suspension stops joining, submitting and withdrawing. Money already released is
-- not taken away by a suspension.
create function public.cmd_clipper_suspend(p_clipper uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clipper_status;
  v_reason text;
begin
  perform internal.require_agency_role('campaign_manager');
  v_reason := internal.required_reason(p_reason);
  select k.status into v_status from public.clipper_profiles k where k.user_id = p_clipper for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status <> 'approved' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.clipper_profiles set status = 'suspended', suspension_reason = v_reason where user_id = p_clipper;
  perform internal.audit_write('clipper.suspended', 'clipper_profiles', p_clipper,
    jsonb_build_object('status', v_status), jsonb_build_object('status', 'suspended', 'reason', v_reason));
  perform internal.notify(p_clipper, 'clipper.suspended', 'أُوقف حسابك مؤقتاً', 'Your account was suspended', '/clipper');
end $$;

create function public.cmd_clipper_reinstate(p_clipper uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clipper_status;
begin
  perform internal.require_agency_role('campaign_manager');
  select k.status into v_status from public.clipper_profiles k where k.user_id = p_clipper for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status <> 'suspended' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.clipper_profiles set status = 'approved', suspension_reason = null where user_id = p_clipper;
  perform internal.audit_write('clipper.reinstated', 'clipper_profiles', p_clipper,
    jsonb_build_object('status', v_status), jsonb_build_object('status', 'approved'));
  perform internal.notify(p_clipper, 'clipper.reinstated', 'أُعيد تفعيل حسابك', 'Your account is active again', '/clipper');
end $$;

-- Applications waiting for a decision, with what the decision needs, for the people who decide.
create function public.clipper_applications_list(p_status public.application_status default 'pending')
returns table (id uuid, user_id uuid, display_name text, full_name text, email text, country text, city text, bio text,
               answers jsonb, sample_links text[], status public.application_status, decision_note text,
               created_at timestamptz, decided_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.id, a.user_id, k.display_name, p.full_name, u.email::text, k.country, k.city, k.bio,
         a.answers, a.sample_links, a.status, a.decision_note, a.created_at, a.decided_at
    from public.clipper_applications a
    join public.clipper_profiles k on k.user_id = a.user_id
    join public.profiles p on p.id = a.user_id
    join auth.users u on u.id = a.user_id
   where a.status = p_status and authz.has_agency_role('community', 'campaign_manager')
   order by a.created_at
   limit 200
$$;

-- ── Funding (BR-6.1, BR-6.2, BR-6.24) ──────────────────────────────────────
alter table public.funding_records add column idempotency_key text unique;

-- What a campaign must receive before it can start: rewards budget + agency fee + VAT.
-- The VAT base is the accountant's decision and has no default (BR-6.24):
--   'fee_only' → VAT on the agency fee;  'full' → VAT on the fee and the rewards budget.
-- Until it is decided, VAT is NOT computed — allowed only while the ledger is simulated,
-- and reported as 'undecided' so every screen can say so. A live ledger refuses instead.
create function internal.campaign_funding_due(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_rewards bigint;
  v_fee bigint;
  v_base text := internal.setting_json('vat_base') #>> '{}';
  v_rate numeric := coalesce((internal.setting_json('vat_rate') #>> '{}')::numeric, 0);
  v_vat bigint := 0;
begin
  select c.rewards_budget, c.fee_amount into v_rewards, v_fee from public.campaigns c where c.id = p_campaign;
  if v_rewards is null or v_fee is null then
    return null;
  end if;
  if v_base = 'fee_only' then
    v_vat := round(v_fee * v_rate / 100);
  elsif v_base = 'full' then
    v_vat := round((v_fee + v_rewards) * v_rate / 100);
  elsif not internal.ledger_is_simulated() then
    perform internal.fail('VAT_BASE_UNSET');
  else
    v_base := 'undecided';
  end if;
  return jsonb_build_object('rewards', v_rewards, 'fee', v_fee, 'vat', v_vat, 'total', v_rewards + v_fee + v_vat,
                            'vat_base', v_base, 'vat_rate', v_rate);
end $$;

-- Where a campaign's funding stands, for finance, the campaign manager, and the client's
-- people who may see billing.
create function public.campaign_funding(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  select c.org_id into v_org from public.campaigns c where c.id = p_campaign;
  if not found or not (authz.has_agency_role('finance', 'campaign_manager') or authz.brand_campaign_with(p_campaign, 'view_billing')) then
    return null;
  end if;
  return jsonb_build_object(
    'due', internal.campaign_funding_due(p_campaign),
    'funded', internal.campaign_funded_txn(p_campaign) is not null,
    'received', coalesce((select sum(f.amount) from public.funding_records f
                           where f.campaign_id = p_campaign and f.status in ('pending', 'confirmed')), 0),
    'client_balance', internal.ledger_balance_of('client_funding', v_org),
    'budget_balance', internal.ledger_balance_of('campaign_budget', null, p_campaign),
    'refundable', internal.ledger_balance_of('client_refundable', v_org),
    'simulated', internal.ledger_is_simulated());
end $$;

-- BR-6.1: finance records money received from the client for an approved campaign.
-- The same key sent twice records once.
create function public.cmd_funding_record(
  p_campaign uuid, p_amount bigint, p_method public.funding_method, p_provider_ref text, p_idempotency_key text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
  v_existing public.funding_records;
  v_simulated boolean := internal.ledger_is_simulated();
  v_id uuid;
begin
  perform internal.require_agency_role('finance');
  if p_idempotency_key is null or length(p_idempotency_key) not between 8 and 120 then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  select * into v_existing from public.funding_records f where f.idempotency_key = p_idempotency_key;
  if found then
    if v_existing.campaign_id <> p_campaign or v_existing.amount <> p_amount then
      perform internal.fail('IDEMPOTENCY_KEY_REUSED');
    end if;
    return v_existing.id;
  end if;
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_row.status <> 'approved' then
    perform internal.fail('INVALID_STATE');
  end if;
  if internal.campaign_funded_txn(p_campaign) is not null then
    perform internal.fail('ALREADY_FUNDED');
  end if;
  if p_method is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if v_simulated and p_method <> 'simulated' then
    perform internal.fail('SIMULATION_ONLY');   -- D7: no real money until a provider is chosen
  end if;
  perform internal.clean_amount(p_amount, true);

  insert into public.funding_records (campaign_id, amount, method, provider_ref, recorded_by, is_simulated, idempotency_key)
  values (p_campaign, p_amount, p_method, internal.clean_text(p_provider_ref, 120), authz.uid(), v_simulated, p_idempotency_key)
  returning id into v_id;
  perform internal.ledger_transfer('funding_recorded', 'funding:' || v_id::text,
    internal.ledger_account('external'), internal.ledger_account('client_funding', v_row.org_id),
    p_amount, v_simulated, authz.uid(), p_campaign, null, null, null, 'received from the client');
  perform internal.audit_write('funding.recorded', 'funding_records', v_id, null,
    jsonb_build_object('campaign_id', p_campaign, 'amount', p_amount, 'method', p_method, 'simulated', v_simulated));
  return v_id;
end $$;

-- BR-6.2: finance allocates what the client paid to the campaign — rewards budget, agency
-- fee and VAT, in one balanced entry. A campaign is funded exactly once: the ledger key is
-- the campaign itself, so a repeat (or a second finance officer) cannot allocate twice.
create function public.cmd_funding_confirm(p_campaign uuid) returns jsonb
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
  perform internal.audit_write('funding.confirmed', 'campaigns', p_campaign, null, v_due || jsonb_build_object('txn_id', v_txn));
  perform internal.notify_agency(array['campaign_manager']::public.member_role[], 'campaign.funded',
    'اكتمل تمويل الحملة: ' || v_row.code, 'Campaign funded: ' || v_row.code, internal.campaign_link('admin', p_campaign));
  return jsonb_build_object('funded', true, 'txn_id', v_txn) || v_due;
end $$;

-- ── Who may call what ──────────────────────────────────────────────────────
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
revoke all on all functions in schema authz    from public, anon;

grant execute on function
  authz.clipper_active_in_campaign(uuid), authz.clipper_file(uuid), authz.can_upload_asset(text)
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
  public.cmd_campaign_prepare_upload(uuid, text, bigint),
  public.cmd_campaign_add_asset(uuid, text, public.asset_kind, text),
  public.cmd_campaign_add_link(uuid, text, public.asset_kind, text),
  public.cmd_campaign_remove_asset(uuid),
  public.cmd_campaign_set_asset_visibility(uuid, boolean),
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
  public.cmd_funding_confirm(uuid)
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text),
  public.cmd_file_attest(text, text, text, bigint),
  public.cmd_file_release(text, text),
  public.cmd_run_due_campaigns()
to service_role;
