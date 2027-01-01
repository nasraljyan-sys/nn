-- Clip Mode · 0033 · What the review before the launch found in the database.
--
-- Six changes the owner approved on 1 January 2027 (docs/reports/PRE-LAUNCH-REVIEW.md):
--   1. a campaign's history no longer names the clipper whose clip closed it to new clips;
--   2. a campaign that closed on money only set aside opens again when that money comes back;
--   3. a cover can be taken away after the campaign is settled, because a permission can be withdrawn (BR-8.6);
--   4. a person is not erased while a campaign cancelled half-way still waits for its settlement;
--   5. a campaign cancelled before it ran gives back what was paid above the amount due, and its
--      invoice is answered by a credit note;
--   6. an accepted clip the budget could not pay is paid, oldest first, when money returns to it.
-- Each function is restated from the file named above it; what differs is said there. No
-- recorded amount changes.

-- ── 1. The history of a campaign (0015) ────────────────────────────────────
-- `submissions_closed` is the system's act, whoever's clip set it off: no name, for anyone.
-- `submissions_reopened` is new, and the system's as well.
create or replace function public.campaign_timeline(p_campaign uuid)
returns table (
  at timestamptz, kind text, from_status public.campaign_status, to_status public.campaign_status,
  reason text, actor_name text, actor_side text, on_behalf boolean, subject text,
  content_kind public.asset_kind, terms_version int, amount bigint, simulated boolean
)
language sql stable security definer set search_path = '' as $$
  with caller as (
    select authz.is_agency() as agency,
           authz.is_agency() or authz.brand_campaign(p_campaign) as allowed,
           internal.can_see_funding(p_campaign) as money
  ),
  steps as (
    select a.id, a.at, a.actor_id, a.actor_role, a.before as b, a.after as f,
           case
             when a.action = 'campaign.created' then 'created'
             when a.action = 'campaign.draft_updated' then 'draft_updated'
             when a.action = 'campaign.asset_added' then 'content_added'
             when a.action = 'campaign.asset_removed' then 'content_removed'
             when a.action = 'campaign.asset_visibility' then
               case when (a.after ->> 'visible_to_clippers')::boolean then 'content_shown' else 'content_hidden' end
             when a.action = 'campaign.terms_set' then 'terms_set'
             when a.action = 'campaign.terms_published' then 'instructions_published'
             when a.action = 'campaign.pause_requested' then 'pause_requested'
             when a.action = 'campaign.pause_request_dismissed' then 'pause_request_dismissed'
             when a.action = 'campaign.submissions_closed' then 'submissions_closed'
             when a.action = 'campaign.submissions_reopened' then 'submissions_reopened'
             when a.action = 'campaign.funding_refunded' then 'funding_refunded'
             when a.action = 'funding.recorded' then 'funding_recorded'
             when a.action = 'funding.confirmed' then 'funding_confirmed'
             when a.action = 'campaign.participant_removed' then 'participant_removed'
             -- A change of state: campaign.<new state>, with the state it left in `before`.
             when a.entity = 'campaigns' and a.before ? 'status' and a.after ? 'status' then 'state'
             when a.action = 'campaign.settled' then 'settled'
           end as kind
      from public.audit_log a
     where internal.audit_campaign(a.entity, a.entity_id, a.before, a.after) = p_campaign::text
  )
  select s.at,
         s.kind,
         case when s.kind = 'state' then (s.b ->> 'status')::public.campaign_status end,
         case s.kind when 'state' then (s.f ->> 'status')::public.campaign_status
                     when 'created' then 'draft'::public.campaign_status end,
         case s.kind when 'state' then s.f ->> 'reason'
                     when 'instructions_published' then s.f ->> 'note'
                     when 'pause_requested' then s.f ->> 'reason'
                     when 'pause_request_dismissed' then s.b ->> 'reason'
                     when 'participant_removed' then s.f ->> 'reason' end,
         case when s.kind not in ('submissions_closed', 'submissions_reopened') then p.full_name end,
         case when s.actor_id is null or s.kind in ('submissions_closed', 'submissions_reopened') then 'system'
              when s.actor_role in ('agency', 'brand') then s.actor_role
              when exists (select 1 from public.memberships m
                            where m.user_id = s.actor_id and m.org_id = authz.agency_org()) then 'agency'
              else 'brand' end,
         case when s.kind = 'created' then (s.f ->> 'on_behalf')::boolean end,
         case when s.kind in ('content_added', 'content_removed', 'content_shown', 'content_hidden')
                then coalesce(s.f ->> 'title', s.b ->> 'title')
              when s.kind = 'participant_removed' and c.agency
                then (select k.display_name from public.clipper_profiles k where k.user_id::text = s.f ->> 'clipper_id') end,
         case when s.kind in ('content_added', 'content_removed', 'content_shown', 'content_hidden')
                then coalesce(s.f ->> 'kind', s.b ->> 'kind')::public.asset_kind end,
         case when s.kind = 'instructions_published' then (s.f ->> 'version')::int end,
         case when c.money then
           case s.kind when 'funding_recorded' then (s.f ->> 'amount')::bigint
                       when 'funding_confirmed' then (s.f ->> 'total')::bigint
                       when 'funding_refunded' then (s.f ->> 'amount')::bigint end end,
         case when s.kind in ('funding_recorded', 'funding_confirmed', 'funding_refunded')
                then (s.f ->> 'simulated')::boolean end
    from steps s
    cross join caller c
    left join public.profiles p on p.id = s.actor_id
   where c.allowed and s.kind is not null
   order by s.id
$$;

-- ── 2. Closing to new clips, and opening again (0021, BR-2.13) ─────────────
-- Money set aside for clips under review counts, so that no more clips come in than the budget
-- can pay. When those clips are refused the share falls, and the campaign takes clips again.
-- A campaign that ended or was cancelled stays closed. Answers whether it closed now.
create or replace function internal.campaign_close_submissions_if_due(p_campaign uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
  v_free bigint;
  v_due boolean;
begin
  select * into v_row from public.campaigns c where c.id = p_campaign for no key update;
  if v_row.status not in ('active', 'paused') or v_row.close_submissions_pct is null or internal.campaign_funded_txn(p_campaign) is null then
    return false;
  end if;
  v_free := internal.ledger_balance_of('campaign_budget', null, p_campaign);
  v_due := (v_row.rewards_budget - v_free) * 100 >= v_row.close_submissions_pct * v_row.rewards_budget;
  if v_due = (v_row.submissions_closed_at is not null) then
    return false;
  end if;
  update public.campaigns set submissions_closed_at = case when v_due then now() end where id = p_campaign;
  perform internal.audit_write(case when v_due then 'campaign.submissions_closed' else 'campaign.submissions_reopened' end, 'campaigns', p_campaign, null,
    jsonb_build_object('spent_or_reserved', v_row.rewards_budget - v_free, 'close_submissions_pct', v_row.close_submissions_pct));
  return v_due;
end $$;

-- ── 3. A settled campaign's cover (0015, BR-8.6) ───────────────────────────
-- The lock lets one change through: both cover columns emptied, and nothing else touched.
create or replace function internal.campaigns_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- A settled campaign is closed to every change (BR-2.8) but the removal of its cover.
  if old.settled_at is not null then
    if new.cover_file_id is null and new.cover_allowed_by is null
       and to_jsonb(new) - '{cover_file_id,cover_allowed_by,updated_at}'::text[] = to_jsonb(old) - '{cover_file_id,cover_allowed_by,updated_at}'::text[] then
      return new;
    end if;
    raise exception 'CAMPAIGN_LOCKED' using detail = 'a settled campaign cannot be changed';
  end if;
  if new.status is distinct from old.status and not (
       (old.status = 'draft'     and new.status in ('in_review', 'cancelled'))
    or (old.status = 'in_review' and new.status in ('draft', 'approved', 'cancelled'))
    or (old.status = 'approved'  and new.status in ('active', 'cancelled'))
    or (old.status = 'active'    and new.status in ('paused', 'completed', 'cancelled'))
    or (old.status = 'paused'    and new.status in ('active', 'completed', 'cancelled'))
    or (old.status = 'completed' and new.status = 'settled')) then
    raise exception 'INVALID_TRANSITION' using detail = old.status::text || ' -> ' || new.status::text;
  end if;
  -- After approval, prices and limits change only together with a new version of the
  -- instructions (BR-2.12); the budget and the fee are fixed for good.
  if old.status not in ('draft', 'in_review') then
    if new.rewards_budget is distinct from old.rewards_budget
       or new.fee_amount is distinct from old.fee_amount
       or new.fee_model is distinct from old.fee_model
       or new.pricing_model is distinct from old.pricing_model
       or new.org_id is distinct from old.org_id then
      raise exception 'TERMS_FROZEN' using detail = 'budget, fee and pricing model are fixed at approval';
    end if;
    if (new.rate_per_1000 is distinct from old.rate_per_1000
        or new.fixed_reward is distinct from old.fixed_reward
        or new.min_views is distinct from old.min_views
        or new.clip_cap is distinct from old.clip_cap
        or new.clipper_cap is distinct from old.clipper_cap)
       and new.current_terms_version is not distinct from old.current_terms_version then
      raise exception 'TERMS_FROZEN' using detail = 'prices and limits change only with a new version of the instructions';
    end if;
  end if;
  return new;
end $$;

-- ── 4. What must be finished before a person is erased (0031) ──────────────
-- A campaign cancelled while running is unfinished until it is settled: for a clipper with a clip in
-- it, and for a client's last owner when it holds clips or money. An accepted appeal holds a clipper
-- back only while something is still due on it: the campaign may have paid it since (change 6).
create or replace function internal.erasure_blocks(p_user uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(b.word order by b.n), '{}') from (
    select 1 as n, 'balance' as word where exists (
      select 1 from public.ledger_accounts a join public.ledger_balances l on l.account_id = a.id where a.clipper_id = p_user and l.balance <> 0)
    union all select 2, 'withdrawal' where exists (
      select 1 from public.withdrawals w where w.clipper_id = p_user and w.status in ('requested', 'approved'))
    union all select 3, 'appeal' where exists (
      select 1 from public.appeals a where a.clipper_id = p_user and (a.status = 'open' or internal.appeal_due(a.id) > 0))
    union all select 4, 'campaign' where exists (
      select 1 from public.clips k join public.campaigns c on c.id = k.campaign_id
       where k.clipper_id = p_user and c.settled_at is null)
    union all select 5, 'client' where exists (
      select 1 from public.memberships m
       where m.user_id = p_user and 'brand_owner' = any (m.roles)
         and not exists (select 1 from public.memberships o join public.profiles p on p.id = o.user_id and p.status = 'active'
                          where o.org_id = m.org_id and o.user_id <> p_user and 'brand_owner' = any (o.roles))
         and (exists (select 1 from public.memberships o where o.org_id = m.org_id and o.user_id <> p_user)
              or exists (select 1 from public.campaigns c where c.org_id = m.org_id and c.status not in ('draft', 'cancelled', 'settled'))
              or exists (select 1 from public.campaigns c
                          where c.org_id = m.org_id and c.status = 'cancelled' and c.settled_at is null
                            and (exists (select 1 from public.clips k where k.campaign_id = c.id)
                                 or internal.ledger_balance_of('campaign_budget', null, c.id) > 0
                                 or internal.ledger_balance_of('campaign_reserved', null, c.id) > 0))
              or exists (select 1 from public.ledger_accounts a join public.ledger_balances l on l.account_id = a.id
                          where a.org_id = m.org_id and a.kind in ('client_funding', 'client_refundable') and l.balance <> 0)
              or exists (select 1 from public.refunds r where r.org_id = m.org_id and r.status = 'requested')))
    union all select 6, 'staff' where exists (
      select 1 from public.memberships m join public.organizations o on o.id = m.org_id and o.type = 'agency' where m.user_id = p_user)
  ) b
$$;

-- ── 5. A campaign cancelled before it ran (0015, BR-2.9) ───────────────────
-- What was received for it and not allocated comes back too, whether finance had confirmed it or
-- not: that is how a payment above the amount due returns. Never more than the client's own money.
create or replace function internal.campaign_refund_funding(p_campaign uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_funded uuid := internal.campaign_funded_txn(p_campaign);
  v_entries jsonb := '[]'::jsonb;
  v_total bigint := 0;
  v_pending bigint;
  v_entry record;
  v_simulated boolean := true;
begin
  select c.org_id into v_org from public.campaigns c where c.id = p_campaign;
  if v_funded is not null then
    select t.is_simulated into v_simulated from public.ledger_transactions t where t.id = v_funded;
    for v_entry in
      select e.account_id, e.amount from public.ledger_entries e where e.txn_id = v_funded and e.direction = 'credit'
    loop
      v_entries := v_entries || jsonb_build_object('account_id', v_entry.account_id, 'direction', 'debit', 'amount', v_entry.amount);
      v_total := v_total + v_entry.amount;
    end loop;
  end if;
  select least(greatest(coalesce(sum(f.amount), 0) - v_total, 0), internal.ledger_balance_of('client_funding', v_org))
    into v_pending from public.funding_records f where f.campaign_id = p_campaign and f.status in ('pending', 'confirmed');
  if v_pending > 0 then
    v_entries := v_entries || jsonb_build_object(
      'account_id', internal.ledger_account('client_funding', v_org), 'direction', 'debit', 'amount', v_pending);
    v_total := v_total + v_pending;
    update public.funding_records set status = 'failed' where campaign_id = p_campaign and status = 'pending';
  end if;
  if v_total = 0 then
    return 0;
  end if;
  v_entries := v_entries || jsonb_build_object(
    'account_id', internal.ledger_account('client_refundable', v_org), 'direction', 'credit', 'amount', v_total);
  perform internal.ledger_post('campaign_settled', 'campaign_refund:' || p_campaign::text, v_entries, v_simulated,
                               authz.uid(), p_campaign, null, null, v_funded, 'cancelled before it ran: refunded in full');
  return v_total;
end $$;

-- The invoice is answered by a credit note with its own lines and its own VAT.
create or replace function public.cmd_campaign_cancel(p_campaign uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_side text := internal.campaign_actor(p_campaign);
  v_reason text := internal.required_reason(p_reason);
  v_row public.campaigns;
  v_refunded bigint := 0;
begin
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  if v_row.status in ('draft', 'in_review', 'approved') then
    v_refunded := internal.campaign_refund_funding(p_campaign);
    perform internal.invoice_issue(p_campaign, 'credit_note',
              (select jsonb_agg(jsonb_build_object('ar', l.description_ar, 'en', l.description_en, 'amount', l.amount) order by l.amount desc, l.id)
                 from public.invoice_lines l where l.invoice_id = i.id),
              i.vat, coalesce(i.vat_base, 'undecided'), coalesce(i.vat_rate, 0))
       from public.invoices i where i.campaign_id = p_campaign and i.kind = 'campaign';
  elsif v_row.status in ('active', 'paused') then
    if not authz.is_owner() then
      perform internal.fail('FORBIDDEN');
    end if;
    update public.campaigns
       set submissions_closed_at = coalesce(submissions_closed_at, now()),
           pause_requested_at = null, pause_requested_by = null, pause_request_note = null
     where id = p_campaign;
  else
    perform internal.fail('INVALID_STATE');
  end if;
  perform internal.campaign_transition(p_campaign, 'cancelled', v_reason);
  if v_refunded > 0 then
    perform internal.audit_write('campaign.funding_refunded', 'campaigns', p_campaign, null,
      jsonb_build_object('amount', v_refunded, 'simulated', internal.ledger_is_simulated()));
  end if;
  if v_side = 'agency' then
    perform internal.notify_brand(v_row.org_id, 'campaign.cancelled',
      'أُلغيت الحملة: ' || v_row.code, 'Campaign cancelled: ' || v_row.code, internal.campaign_link('brand', p_campaign));
  else
    perform internal.notify_agency(array['campaign_manager']::public.member_role[], 'campaign.cancelled',
      'ألغى العميل الحملة: ' || v_row.code, 'The client cancelled campaign: ' || v_row.code, internal.campaign_link('admin', p_campaign));
  end if;
end $$;

-- ── 6. Accepted clips the budget could not pay (BR-5.2) ────────────────────
-- Money returns to a budget when a clip is refused or its reward reversed. The five-minute task and the
-- settlement then pay what accepted clips are still owed, the one submitted first before the others.
-- A clip somebody is working on is left for the next run: waiting for it here, with the campaign
-- held, could make two transactions wait for each other.
create function internal.campaign_pay_uncovered(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_clip uuid;
begin
  for v_clip in
    select k.id from public.clips k join public.reward_accruals r on r.clip_id = k.id
     where k.campaign_id = p_campaign and k.status = 'approved' and r.uncovered > 0
     order by k.submitted_at, k.id
  loop
    exit when internal.ledger_balance_of('campaign_budget', null, p_campaign) <= 0;
    perform 1 from public.clips k where k.id = v_clip and k.status = 'approved' for key share skip locked;
    if found then
      perform internal.reward_recompute(v_clip);
    end if;
  end loop;
end $$;

-- The five-minute task (0015): first what is owed, then whether a campaign ends or closes.
create or replace function internal.campaigns_run_due() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_count int := 0;
begin
  for v_id in
    select distinct k.campaign_id from public.reward_accruals r
      join public.clips k on k.id = r.clip_id and k.status = 'approved'
      join public.campaigns c on c.id = k.campaign_id and c.settled_at is null
     where r.uncovered > 0 order by k.campaign_id
  loop
    perform internal.campaign_pay_uncovered(v_id);
  end loop;
  for v_id in
    select c.id from public.campaigns c where c.status in ('active', 'paused') order by c.id
  loop
    if exists (select 1 from public.campaigns c where c.id = v_id and c.ends_at <= now()) then
      perform internal.campaign_complete(v_id, 'ended');
      v_count := v_count + 1;
    elsif internal.campaign_funded_txn(v_id) is not null
          and internal.ledger_balance_of('campaign_budget', null, v_id) = 0
          and internal.ledger_balance_of('campaign_reserved', null, v_id) = 0 then
      perform internal.campaign_complete(v_id, 'budget_exhausted');
      v_count := v_count + 1;
    else
      perform internal.campaign_close_submissions_if_due(v_id);
    end if;
  end loop;
  return v_count;
end $$;

-- The settlement (0027): what is left goes back to the client only after accepted clips are paid.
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
  -- Clips before the campaign, the order of every other command.
  perform 1 from public.clips k join public.reward_accruals r on r.clip_id = k.id
    where k.campaign_id = p_campaign and r.uncovered > 0 order by k.id for key share of k;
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

  perform internal.campaign_pay_uncovered(p_campaign);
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

-- ── Who may call what ──────────────────────────────────────────────────────
-- Nothing new is open to anybody: the new function is the database's own.
revoke all on all functions in schema internal from public, anon, authenticated;
