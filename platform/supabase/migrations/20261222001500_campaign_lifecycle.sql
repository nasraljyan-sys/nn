-- Clip Mode · 0015 · The campaign lifecycle (docs/specs/BUSINESS-RULES.md §2) and joining (§8).
--
--   draft ──► in_review ──► approved ──► active ◄──► paused
--     ▲           │             │           │           │
--     └───────────┘             │           ▼           ▼
--                               │       completed ──► settled
--                               ▼           ▲
--                           cancelled ◄─────┘  (from any state before settlement, on conditions)
--
-- Two layers enforce it:
--   1. a trigger on `campaigns` refuses every status change that is not an arrow above,
--      whoever makes it and however (BR-2.14);
--   2. each arrow has one command that checks who is asking and the arrow's conditions,
--      writes the state history and the audit log.

-- ── The arrows, enforced on the table itself ───────────────────────────────
create function internal.campaigns_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- A settled campaign is closed to every change (BR-2.8).
  if old.settled_at is not null then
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
create trigger campaigns_guard before update on public.campaigns
  for each row execute function internal.campaigns_guard();

-- One place that moves a campaign along an arrow and records it (BR-2.14).
create function internal.campaign_transition(
  p_campaign uuid, p_to public.campaign_status, p_reason text default null, p_actor uuid default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_from public.campaign_status;
begin
  select c.status into v_from from public.campaigns c where c.id = p_campaign for update;
  update public.campaigns set status = p_to, status_reason = p_reason where id = p_campaign;
  -- clock_timestamp(): two steps taken in one transaction still keep their order.
  insert into public.campaign_state_events (campaign_id, from_status, to_status, actor_id, reason, at)
  values (p_campaign, v_from, p_to, coalesce(p_actor, authz.uid()), p_reason, clock_timestamp());
  perform internal.audit_write('campaign.' || p_to::text, 'campaigns', p_campaign,
    jsonb_build_object('status', v_from), jsonb_build_object('status', p_to, 'reason', p_reason), p_actor);
end $$;

create function internal.required_reason(p_reason text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := internal.clean_text(p_reason, 1000);
begin
  if v is null or length(v) < 3 then
    perform internal.fail('REASON_REQUIRED');
  end if;
  return v;
end $$;

-- The campaign row, locked, for a command that only the agency's campaign managers run.
create function internal.campaign_for_manager(p_campaign uuid) returns public.campaigns
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
begin
  if internal.campaign_actor(p_campaign) <> 'agency' then
    perform internal.fail('FORBIDDEN');
  end if;
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  return v_row;
end $$;

create function internal.campaign_link(p_panel text, p_campaign uuid) returns text
language sql immutable set search_path = '' as $$
  select '/' || p_panel || '/campaigns/' || p_campaign::text
$$;

-- ── Drafts ─────────────────────────────────────────────────────────────────
create function internal.clean_platforms(p_platforms public.platform_t[]) returns public.platform_t[]
language plpgsql immutable set search_path = '' as $$
declare
  v public.platform_t[];
begin
  select array_agg(distinct x order by x) into v from unnest(coalesce(p_platforms, '{}')) as x where x is not null;
  if v is null or cardinality(v) < 1 then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  return v;
end $$;

create function internal.clean_amount(p_amount bigint, p_required boolean default false) returns bigint
language plpgsql immutable set search_path = '' as $$
begin
  if (p_amount is null and p_required) or p_amount <= 0 or p_amount > 100000000000 then   -- one billion riyals
    perform internal.fail('VALIDATION_FAILED');
  end if;
  return p_amount;
end $$;

-- BR-2: a client with the right to request campaigns starts one for their organisation;
-- a campaign manager starts one for any client, on its behalf (D3).
create function public.cmd_campaign_create_draft(
  p_org_id           uuid,
  p_title_ar         text,
  p_title_en         text,
  p_objective        text,
  p_audience_note    text,
  p_category         text,
  p_platforms        public.platform_t[],
  p_requested_budget bigint          -- halalas; what the client has in mind, not a commitment
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_agency boolean;
  v_id uuid;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  v_agency := authz.has_agency_role('campaign_manager');
  if not exists (select 1 from public.organizations o
                  where o.id = p_org_id and o.type = 'brand' and o.status = 'active'
                    and (authz.is_agency() or o.id = any (authz.brand_orgs()))) then
    perform internal.fail('NOT_FOUND');
  end if;
  if not (v_agency or p_org_id = any (authz.brand_orgs_with('request_campaign'))) then
    perform internal.fail('FORBIDDEN');
  end if;

  insert into public.campaigns (org_id, title_ar, title_en, objective, audience_note, category, platforms,
                                requested_budget, created_by, managed_by)
  values (p_org_id, internal.clean_name(p_title_ar, 160), internal.clean_text(p_title_en, 160),
          internal.clean_text(p_objective, 2000), internal.clean_text(p_audience_note, 1000),
          internal.clean_text(p_category, 60), internal.clean_platforms(p_platforms),
          internal.clean_amount(p_requested_budget), authz.uid(), case when v_agency then authz.uid() end)
  returning id into v_id;
  insert into public.campaign_state_events (campaign_id, from_status, to_status, actor_id, at)
  values (v_id, null, 'draft', authz.uid(), clock_timestamp());
  perform internal.audit_write('campaign.created', 'campaigns', v_id, null,
    jsonb_build_object('org_id', p_org_id, 'on_behalf', v_agency));
  return v_id;
end $$;

create function public.cmd_campaign_update_draft(
  p_campaign         uuid,
  p_title_ar         text,
  p_title_en         text,
  p_objective        text,
  p_audience_note    text,
  p_category         text,
  p_platforms        public.platform_t[],
  p_requested_budget bigint
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_side text := internal.campaign_actor(p_campaign);
  v_status public.campaign_status;
begin
  select c.status into v_status from public.campaigns c where c.id = p_campaign for update;
  if v_status <> 'draft' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.campaigns
     set title_ar = internal.clean_name(p_title_ar, 160),
         title_en = internal.clean_text(p_title_en, 160),
         objective = internal.clean_text(p_objective, 2000),
         audience_note = internal.clean_text(p_audience_note, 1000),
         category = internal.clean_text(p_category, 60),
         platforms = internal.clean_platforms(p_platforms),
         requested_budget = internal.clean_amount(p_requested_budget)
   where id = p_campaign;
  perform internal.audit_write('campaign.draft_updated', 'campaigns', p_campaign, null, jsonb_build_object('side', v_side));
end $$;

-- BR-2.1  draft → in_review
create function public.cmd_campaign_submit(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_side text := internal.campaign_actor(p_campaign);
  v_row public.campaigns;
  v_missing text[] := '{}';
begin
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  if v_row.status <> 'draft' then
    perform internal.fail('INVALID_STATE');
  end if;
  if v_row.objective is null then v_missing := array_append(v_missing, 'objective'); end if;
  if v_row.requested_budget is null then v_missing := array_append(v_missing, 'requested_budget'); end if;
  if not exists (select 1 from public.campaign_assets a where a.campaign_id = p_campaign and a.kind = 'raw') then
    v_missing := array_append(v_missing, 'raw_content');
  end if;
  if cardinality(v_missing) > 0 then
    perform internal.fail('CAMPAIGN_INCOMPLETE', array_to_string(v_missing, ','));
  end if;
  perform internal.campaign_transition(p_campaign, 'in_review');
  perform internal.notify_agency(array['campaign_manager']::public.member_role[], 'campaign.submitted',
    'حملة بانتظار المراجعة: ' || v_row.code, 'Campaign waiting for review: ' || v_row.code,
    internal.campaign_link('admin', p_campaign));
end $$;

-- BR-2.2  in_review → draft, with a written note for the client
create function public.cmd_campaign_return(p_campaign uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
  v_note text := internal.required_reason(p_note);
begin
  if v_row.status <> 'in_review' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.campaigns set managed_by = coalesce(managed_by, authz.uid()) where id = p_campaign;
  perform internal.campaign_transition(p_campaign, 'draft', v_note);
  perform internal.notify_brand(v_row.org_id, 'campaign.returned',
    'مطلوب تعديل على الحملة: ' || v_row.code, 'Changes requested on campaign: ' || v_row.code,
    internal.campaign_link('brand', p_campaign));
end $$;

-- ── Commercial terms ───────────────────────────────────────────────────────
-- BR-6.22: the agency fee is a percentage of the rewards budget, a fixed amount, or a
-- percentage with a minimum. Returns the fee in halalas.
create function internal.fee_amount(p_model jsonb, p_rewards_budget bigint) returns bigint
language plpgsql immutable set search_path = '' as $$
declare
  v_type text := p_model ->> 'type';
  v_percent numeric;
  v_amount bigint;
begin
  if jsonb_typeof(p_model) is distinct from 'object' or v_type is null or v_type not in ('percent', 'fixed', 'percent_min') then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if v_type = 'fixed' then
    v_amount := (p_model ->> 'amount')::bigint;
    if v_amount is null or v_amount < 0 then
      perform internal.fail('VALIDATION_FAILED');
    end if;
    return v_amount;
  end if;
  v_percent := (p_model ->> 'percent')::numeric;
  if v_percent is null or v_percent < 0 or v_percent > 100 then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  v_amount := round(p_rewards_budget * v_percent / 100);
  if v_type = 'percent_min' then
    if (p_model ->> 'minimum') is null or (p_model ->> 'minimum')::bigint < 0 then
      perform internal.fail('VALIDATION_FAILED');
    end if;
    v_amount := greatest(v_amount, (p_model ->> 'minimum')::bigint);
  end if;
  return v_amount;
exception when invalid_text_representation or numeric_value_out_of_range then
  perform internal.fail('VALIDATION_FAILED');
  return null;
end $$;

-- The campaign manager sets prices, limits, fee and dates while the campaign is in review.
-- Nothing has a built-in value (D6); the three time/percentage settings fall back to the
-- agency's settings when left empty.
--   p_terms: { pricing_model, rate_per_1000, fixed_reward, min_views, clip_cap, clipper_cap,
--              rewards_budget, fee_model, review_reserve_pct, close_submissions_pct,
--              earning_window_days, hold_days, client_can_review, starts_at, ends_at,
--              audience_rule }
-- `audience_rule` is the audience condition in words (BR-4.7), at most 500 characters; left
-- out or empty, the campaign has none. It is kept as a JSON string in campaigns.audience_rule,
-- which is how clippers read it from clipper_campaigns. Checking it is Module 6's work.
create function public.cmd_campaign_set_terms(p_campaign uuid, p_terms jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
  t jsonb := coalesce(p_terms, '{}'::jsonb);
  v_model public.pricing_t;
  v_rate bigint;
  v_fixed bigint;
  v_budget bigint;
  v_fee bigint;
  v_fee_model jsonb;
  v_starts timestamptz;
  v_ends timestamptz;
  v_close numeric;
  v_reserve numeric;
  v_window int;
  v_hold int;
  v_min bigint;
  v_clip_cap bigint;
  v_clipper_cap bigint;
  v_audience text;
begin
  if v_row.status <> 'in_review' then
    perform internal.fail('INVALID_STATE');
  end if;
  begin
    if jsonb_typeof(t) <> 'object' or (t ->> 'pricing_model') is null
       or (t ->> 'pricing_model') not in ('cpm', 'fixed', 'hybrid')
       or jsonb_typeof(t -> 'audience_rule') not in ('string', 'null') then
      perform internal.fail('VALIDATION_FAILED');
    end if;
    v_audience := internal.clean_text(t ->> 'audience_rule', 500);
    v_model := (t ->> 'pricing_model')::public.pricing_t;
    v_rate := case when v_model in ('cpm', 'hybrid') then internal.clean_amount((t ->> 'rate_per_1000')::bigint, true) end;
    v_fixed := case when v_model in ('fixed', 'hybrid') then internal.clean_amount((t ->> 'fixed_reward')::bigint, true) end;
    v_budget := internal.clean_amount((t ->> 'rewards_budget')::bigint, true);
    v_fee_model := t -> 'fee_model';
    v_fee := internal.fee_amount(v_fee_model, v_budget);
    v_min := coalesce((t ->> 'min_views')::bigint, 0);
    v_clip_cap := internal.clean_amount((t ->> 'clip_cap')::bigint);
    v_clipper_cap := internal.clean_amount((t ->> 'clipper_cap')::bigint);
    -- Dates arrive as ISO 8601 with a zone; words such as 'tomorrow' are not dates here.
    if (t ->> 'starts_at') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$'
       or (t ->> 'ends_at') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$' then
      perform internal.fail('VALIDATION_FAILED');
    end if;
    v_starts := (t ->> 'starts_at')::timestamptz;
    v_ends := (t ->> 'ends_at')::timestamptz;
    v_reserve := coalesce((t ->> 'review_reserve_pct')::numeric, 0);
    v_close := coalesce((t ->> 'close_submissions_pct')::numeric, internal.setting_int('close_submissions_pct', 90));
    v_window := coalesce((t ->> 'earning_window_days')::int, internal.setting_int('earning_window_days', 30));
    v_hold := coalesce((t ->> 'hold_days')::int, internal.setting_int('hold_days', 3));
    if v_min < 0 or v_starts is null or v_ends is null or v_ends <= v_starts or v_ends <= now()
       or v_reserve < 0 or v_reserve > 100 or v_close <= 0 or v_close > 100
       or v_window < 1 or v_window > 365 or v_hold < 0 or v_hold > 90
       or jsonb_typeof(coalesce(t -> 'client_can_review', 'false'::jsonb)) <> 'boolean' then
      perform internal.fail('VALIDATION_FAILED');
    end if;
  exception when invalid_text_representation or numeric_value_out_of_range or datetime_field_overflow
              or invalid_datetime_format then
    perform internal.fail('VALIDATION_FAILED');
  end;

  update public.campaigns
     set pricing_model = v_model,
         rate_per_1000 = v_rate,
         fixed_reward = v_fixed,
         min_views = v_min,
         clip_cap = v_clip_cap,
         clipper_cap = v_clipper_cap,
         rewards_budget = v_budget,
         fee_model = v_fee_model,
         fee_amount = v_fee,
         review_reserve_pct = v_reserve,
         close_submissions_pct = v_close,
         earning_window_days = v_window,
         hold_days = v_hold,
         client_can_review = coalesce((t ->> 'client_can_review')::boolean, false),
         starts_at = v_starts,
         ends_at = v_ends,
         audience_rule = to_jsonb(v_audience),
         managed_by = coalesce(managed_by, authz.uid())
   where id = p_campaign;
  perform internal.audit_write('campaign.terms_set', 'campaigns', p_campaign,
    jsonb_build_object('rewards_budget', v_row.rewards_budget, 'fee_amount', v_row.fee_amount, 'rate_per_1000', v_row.rate_per_1000,
                       'fixed_reward', v_row.fixed_reward, 'pricing_model', v_row.pricing_model),
    jsonb_build_object('rewards_budget', v_budget, 'fee_amount', v_fee, 'fee_model', v_fee_model, 'rate_per_1000', v_rate,
                       'fixed_reward', v_fixed, 'pricing_model', v_model, 'starts_at', v_starts, 'ends_at', v_ends,
                       'audience_rule', v_audience));
  return jsonb_build_object('fee_amount', v_fee);
end $$;

-- The prices and limits that apply to clips submitted under a version of the instructions.
create function internal.campaign_terms_snapshot(p_campaign uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pricing_model', c.pricing_model, 'rate_per_1000', c.rate_per_1000, 'fixed_reward', c.fixed_reward,
    'min_views', c.min_views, 'clip_cap', c.clip_cap, 'clipper_cap', c.clipper_cap,
    'earning_window_days', c.earning_window_days, 'hold_days', c.hold_days,
    'rewards_budget', c.rewards_budget, 'fee_amount', c.fee_amount,
    'starts_at', c.starts_at, 'ends_at', c.ends_at)
    from public.campaigns c where c.id = p_campaign
$$;

-- Publishes a new version of the instructions. Versions are never edited (BR-2.12).
--   * In review: as many versions as needed before approval.
--   * After approval: a version needs a written reason, and may carry new prices and limits
--     (`p_changes`: rate_per_1000, fixed_reward, min_views, clip_cap, clipper_cap). They apply
--     to clips submitted from then on; a clip keeps the version it was submitted under.
--   p_requirements: { "hashtags": ["..."], "disclosure": true }
create function public.cmd_campaign_publish_terms(
  p_campaign     uuid,
  p_body_ar      text,
  p_body_en      text,
  p_requirements jsonb,
  p_change_note  text default null,
  p_changes      jsonb default null
) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
  v_body text := btrim(coalesce(p_body_ar, ''));
  v_req jsonb := coalesce(p_requirements, '{}'::jsonb);
  v_changes jsonb := coalesce(p_changes, '{}'::jsonb);
  v_note text := internal.clean_text(p_change_note, 1000);
  v_version int;
  v_key text;
begin
  if v_row.status not in ('in_review', 'approved', 'active', 'paused') then
    perform internal.fail('INVALID_STATE');
  end if;
  if length(v_body) < 10 or length(v_body) > 8000
     or jsonb_typeof(v_req) <> 'object' or jsonb_typeof(v_changes) <> 'object'
     or exists (select 1 from jsonb_object_keys(v_req) k where k not in ('hashtags', 'disclosure'))
     or (v_req ? 'disclosure' and jsonb_typeof(v_req -> 'disclosure') <> 'boolean')
     or (v_req ? 'hashtags' and (jsonb_typeof(v_req -> 'hashtags') <> 'array' or jsonb_array_length(v_req -> 'hashtags') > 10
         or exists (select 1 from jsonb_array_elements(v_req -> 'hashtags') h
                     where jsonb_typeof(h) <> 'string' or length(h #>> '{}') not between 1 and 60))) then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if v_row.status = 'in_review' then
    if v_changes <> '{}'::jsonb then
      perform internal.fail('VALIDATION_FAILED');   -- in review, prices are set with cmd_campaign_set_terms
    end if;
  else
    if v_note is null or length(v_note) < 3 then
      perform internal.fail('REASON_REQUIRED');
    end if;
    for v_key in select jsonb_object_keys(v_changes) loop
      if v_key not in ('rate_per_1000', 'fixed_reward', 'min_views', 'clip_cap', 'clipper_cap')
         or (v_key = 'rate_per_1000' and v_row.pricing_model = 'fixed')
         or (v_key = 'fixed_reward' and v_row.pricing_model = 'cpm') then
        perform internal.fail('VALIDATION_FAILED');
      end if;
    end loop;
  end if;

  v_version := coalesce(v_row.current_terms_version, 0) + 1;
  begin
    update public.campaigns
       set current_terms_version = v_version,
           rate_per_1000 = case when v_changes ? 'rate_per_1000' then internal.clean_amount((v_changes ->> 'rate_per_1000')::bigint, true) else rate_per_1000 end,
           fixed_reward = case when v_changes ? 'fixed_reward' then internal.clean_amount((v_changes ->> 'fixed_reward')::bigint, true) else fixed_reward end,
           min_views = case when v_changes ? 'min_views' then greatest(coalesce((v_changes ->> 'min_views')::bigint, 0), 0) else min_views end,
           clip_cap = case when v_changes ? 'clip_cap' then internal.clean_amount((v_changes ->> 'clip_cap')::bigint) else clip_cap end,
           clipper_cap = case when v_changes ? 'clipper_cap' then internal.clean_amount((v_changes ->> 'clipper_cap')::bigint) else clipper_cap end
     where id = p_campaign;
  exception when invalid_text_representation or numeric_value_out_of_range or check_violation then
    perform internal.fail('VALIDATION_FAILED');
  end;
  insert into public.campaign_terms_versions (campaign_id, version, body_ar, body_en, requirements, terms, change_note, published_by)
  values (p_campaign, v_version, v_body, internal.clean_text(p_body_en, 8000), v_req,
          internal.campaign_terms_snapshot(p_campaign), v_note, authz.uid());
  perform internal.audit_write('campaign.terms_published', 'campaigns', p_campaign, null,
    jsonb_build_object('version', v_version, 'changes', v_changes, 'note', v_note));

  if v_row.status in ('active', 'paused') then
    insert into public.notifications (user_id, kind, title_ar, title_en, link)
    select p.clipper_id, 'campaign.terms_updated',
           'تحديث على تعليمات الحملة: ' || v_row.code, 'Campaign instructions updated: ' || v_row.code,
           internal.campaign_link('clipper', p_campaign)
      from public.campaign_participants p where p.campaign_id = p_campaign and p.status = 'joined';
  end if;
  return v_version;
end $$;

-- BR-2.3  in_review → approved: the commercial terms are complete and become fixed.
-- The instructions may have been published before the prices were final, so the current
-- version's snapshot of the terms is brought up to what is being approved. Nobody can have
-- accepted a version yet — a campaign is joined only once it runs — so the version a clipper
-- accepts always carries the approved prices. It is the one change a version ever sees, and
-- the table allows it only here, while the campaign is still in review (migration 0017).
create function public.cmd_campaign_approve(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
  v_missing text[] := '{}';
begin
  if v_row.status <> 'in_review' then
    perform internal.fail('INVALID_STATE');
  end if;
  if v_row.pricing_model is null or v_row.rewards_budget is null or v_row.fee_amount is null
     or v_row.starts_at is null or v_row.ends_at is null then
    v_missing := array_append(v_missing, 'commercial_terms');
  end if;
  if v_row.current_terms_version is null then
    v_missing := array_append(v_missing, 'instructions');
  end if;
  if cardinality(v_missing) > 0 then
    perform internal.fail('TERMS_INCOMPLETE', array_to_string(v_missing, ','));
  end if;
  if v_row.ends_at <= now() then
    perform internal.fail('CAMPAIGN_ENDED');
  end if;
  update public.campaigns set managed_by = coalesce(managed_by, authz.uid()) where id = p_campaign;
  update public.campaign_terms_versions v
     set terms = internal.campaign_terms_snapshot(p_campaign)
   where v.campaign_id = p_campaign and v.version = v_row.current_terms_version;
  perform internal.campaign_transition(p_campaign, 'approved');
  perform internal.notify_brand(v_row.org_id, 'campaign.approved',
    'اعتُمدت الحملة: ' || v_row.code, 'Campaign approved: ' || v_row.code, internal.campaign_link('brand', p_campaign));
  perform internal.notify_agency(array['finance']::public.member_role[], 'campaign.awaiting_funding',
    'حملة بانتظار التمويل: ' || v_row.code, 'Campaign waiting for funding: ' || v_row.code,
    internal.campaign_link('admin', p_campaign));
end $$;

-- ── Funding, as far as the lifecycle needs it ──────────────────────────────
-- A campaign is funded when its allocation was posted to the ledger (BR-6.2) and not undone.
create function internal.campaign_funded_txn(p_campaign uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select t.id from public.ledger_transactions t
   where t.campaign_id = p_campaign and t.kind = 'campaign_funded'
     and not exists (select 1 from public.ledger_transactions r where r.reverses_txn_id = t.id)
$$;

create function internal.ledger_balance_of(
  p_kind public.account_kind, p_org uuid default null, p_campaign uuid default null, p_clipper uuid default null
) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select b.balance from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
     where a.kind = p_kind and a.org_id is not distinct from p_org
       and a.campaign_id is not distinct from p_campaign and a.clipper_id is not distinct from p_clipper), 0)
$$;

create function internal.ledger_is_simulated() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(internal.setting_json('ledger_mode') #>> '{}', 'simulated') <> 'live'
$$;

-- BR-2.4  approved → active: funded in full, and the start date has come.
create function public.cmd_campaign_activate(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
begin
  if v_row.status <> 'approved' then
    perform internal.fail('INVALID_STATE');
  end if;
  if internal.campaign_funded_txn(p_campaign) is null
     or internal.ledger_balance_of('campaign_budget', null, p_campaign) < v_row.rewards_budget then
    perform internal.fail('CAMPAIGN_NOT_FUNDED');
  end if;
  if v_row.starts_at > now() then
    perform internal.fail('CAMPAIGN_NOT_STARTED');
  end if;
  if v_row.ends_at <= now() then
    perform internal.fail('CAMPAIGN_ENDED');
  end if;
  insert into public.campaign_stats (campaign_id, remaining) values (p_campaign, v_row.rewards_budget)
  on conflict (campaign_id) do update set remaining = excluded.remaining, updated_at = now();
  perform internal.campaign_transition(p_campaign, 'active');
  perform internal.notify_brand(v_row.org_id, 'campaign.active',
    'بدأت الحملة: ' || v_row.code, 'Campaign is live: ' || v_row.code, internal.campaign_link('brand', p_campaign));
end $$;

-- BR-2.5  active → paused. New clips stop; review and counting of what was submitted go on.
create function public.cmd_campaign_pause(p_campaign uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
  v_reason text := internal.required_reason(p_reason);
begin
  if v_row.status <> 'active' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.campaigns
     set pause_requested_at = null, pause_requested_by = null, pause_request_note = null
   where id = p_campaign;
  perform internal.campaign_transition(p_campaign, 'paused', v_reason);
  perform internal.notify_brand(v_row.org_id, 'campaign.paused',
    'أُوقفت الحملة مؤقتاً: ' || v_row.code, 'Campaign paused: ' || v_row.code, internal.campaign_link('brand', p_campaign));
end $$;

-- BR-2.6  paused → active
create function public.cmd_campaign_resume(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
begin
  if v_row.status <> 'paused' then
    perform internal.fail('INVALID_STATE');
  end if;
  if v_row.ends_at <= now() then
    perform internal.fail('CAMPAIGN_ENDED');
  end if;
  perform internal.campaign_transition(p_campaign, 'active');
  perform internal.notify_brand(v_row.org_id, 'campaign.active',
    'استُؤنفت الحملة: ' || v_row.code, 'Campaign resumed: ' || v_row.code, internal.campaign_link('brand', p_campaign));
end $$;

-- BR-2.11: the client does not pause a running campaign; they ask, and the manager decides.
create function public.cmd_campaign_request_pause(p_campaign uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_side text := internal.campaign_actor(p_campaign);
  v_reason text := internal.required_reason(p_reason);
  v_row public.campaigns;
begin
  if v_side <> 'brand' then
    perform internal.fail('FORBIDDEN');   -- the agency pauses directly
  end if;
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  if v_row.status <> 'active' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.campaigns
     set pause_requested_at = now(), pause_requested_by = authz.uid(), pause_request_note = v_reason
   where id = p_campaign;
  perform internal.audit_write('campaign.pause_requested', 'campaigns', p_campaign, null, jsonb_build_object('reason', v_reason));
  perform internal.notify_agency(array['campaign_manager']::public.member_role[], 'campaign.pause_requested',
    'العميل يطلب إيقاف الحملة: ' || v_row.code, 'The client asks to pause campaign: ' || v_row.code,
    internal.campaign_link('admin', p_campaign));
end $$;

-- The manager answers a pause request without pausing.
create function public.cmd_campaign_dismiss_pause_request(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
begin
  if v_row.pause_requested_at is null then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.campaigns
     set pause_requested_at = null, pause_requested_by = null, pause_request_note = null
   where id = p_campaign;
  perform internal.audit_write('campaign.pause_request_dismissed', 'campaigns', p_campaign,
    jsonb_build_object('reason', v_row.pause_request_note), null);
  perform internal.notify(v_row.pause_requested_by, 'campaign.pause_request_dismissed',
    'لم يُنفَّذ طلب إيقاف الحملة: ' || v_row.code, 'The pause request was not applied: ' || v_row.code,
    internal.campaign_link('brand', p_campaign));
end $$;

-- BR-2.7  active/paused → completed. Submissions close for good.
create function internal.campaign_complete(p_campaign uuid, p_reason text, p_actor uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
begin
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  if v_row.status not in ('active', 'paused') then
    return;
  end if;
  update public.campaigns
     set completed_at = now(), completion_reason = p_reason,
         submissions_closed_at = coalesce(submissions_closed_at, now()),
         pause_requested_at = null, pause_requested_by = null, pause_request_note = null
   where id = p_campaign;
  perform internal.campaign_transition(p_campaign, 'completed', p_reason, p_actor);
  perform internal.notify_brand(v_row.org_id, 'campaign.completed',
    'اكتملت الحملة: ' || v_row.code, 'Campaign completed: ' || v_row.code, internal.campaign_link('brand', p_campaign));
end $$;

create function public.cmd_campaign_complete(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
begin
  if v_row.status not in ('active', 'paused') then
    perform internal.fail('INVALID_STATE');
  end if;
  perform internal.campaign_complete(p_campaign, 'manual');
end $$;

-- BR-2.13: once this share of the budget is spent or reserved, no new clips are taken; the
-- campaign stays active so that what was submitted is still counted. Returns true when it closed.
create function internal.campaign_close_submissions_if_due(p_campaign uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns;
  v_free bigint;
begin
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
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

-- The periodic task (SYSTEM-ARCHITECTURE §3.4): ends campaigns whose end date has come or
-- whose budget is used up. Running it twice changes nothing the second time.
create function internal.campaigns_run_due() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_count int := 0;
begin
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

-- For a scheduler outside the database (the application server's secret key only).
create function public.cmd_run_due_campaigns() returns int
language sql security definer set search_path = '' as $$
  select internal.campaigns_run_due()
$$;

-- Where the database has its own scheduler (Supabase does), run the task every five minutes.
do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron')
     and current_database() = coalesce(nullif(current_setting('cron.database_name', true), ''), 'postgres') then
    create extension if not exists pg_cron;
    perform cron.schedule('clipmode-campaigns-due', '*/5 * * * *', 'select internal.campaigns_run_due()');
  end if;
exception when others then
  raise notice 'pg_cron is not usable here (%); cmd_run_due_campaigns() must be called by another scheduler', sqlerrm;
end $$;

-- ── Cancelling and settling ────────────────────────────────────────────────
-- Money back in full for a campaign cancelled before it ever ran (BR-2.9): the allocation
-- is undone, and anything received for it but not yet allocated is made refundable too.
create function internal.campaign_refund_funding(p_campaign uuid) returns bigint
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
  select least(coalesce(sum(f.amount), 0), internal.ledger_balance_of('client_funding', v_org))
    into v_pending from public.funding_records f where f.campaign_id = p_campaign and f.status = 'pending';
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

-- BR-2.9   draft / in_review / approved → cancelled: whoever may request it, or the manager.
-- BR-2.10  active / paused → cancelled: the agency owner only. Submissions close; what clippers
--          earned stays theirs; the remainder is settled later (cmd_campaign_settle).
create function public.cmd_campaign_cancel(p_campaign uuid, p_reason text) returns void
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

-- BR-2.8  completed → settled, by finance. Refused while anything is still open:
--   a clip waiting for a decision, an open appeal, money reserved, or an earning window
--   that has not closed. What is left of the budget becomes refundable to the client, and
--   the campaign is locked. A campaign cancelled while running is settled the same way and
--   stays `cancelled`. The campaign can be settled once: the ledger key is the campaign itself.
create function public.cmd_campaign_settle(p_campaign uuid) returns jsonb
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
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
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
  if internal.ledger_balance_of('campaign_reserved', null, p_campaign) > 0 then
    v_blockers := array_append(v_blockers, 'reserved_balance');
  end if;
  if exists (select 1 from public.clips k
              where k.campaign_id = p_campaign and k.status = 'approved'
                and k.submitted_at + make_interval(days => coalesce(v_row.earning_window_days, 0)) > now()) then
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

-- ── Clippers and campaigns (BR-8) ──────────────────────────────────────────
-- What a clipper may know before joining (BR-8.3): price, minimum, cap per clip, hold
-- period and the share of the budget still unspent — never the budget itself or the fee.
create or replace view public.clipper_campaigns with (security_barrier = true) as
select c.id, c.code, c.title_ar, c.title_en, c.objective, c.audience_note, c.category, c.status,
       c.platforms, c.pricing_model, c.rate_per_1000, c.fixed_reward, c.min_views, c.clip_cap,
       c.clipper_cap, c.earning_window_days, c.hold_days, c.audience_rule, c.starts_at, c.ends_at,
       c.submissions_closed_at, c.current_terms_version, c.is_demo,
       o.name_ar as brand_name_ar, o.name_en as brand_name_en,
       coalesce(p.status = 'joined', false) as joined,
       (select greatest(0, least(100, floor(b.balance * 100.0 / c.rewards_budget)))::int
          from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
         where a.kind = 'campaign_budget' and a.campaign_id = c.id and c.rewards_budget > 0) as budget_remaining_pct,
       p.accepted_terms_version,
       p.status as participation
  from public.campaigns c
  join public.organizations o on o.id = c.org_id
  left join public.campaign_participants p
    on p.campaign_id = c.id and p.clipper_id = authz.clipper_id()
 where authz.clipper_id() is not null
   and (
     (c.status = 'active' and authz.clipper_approved())
     or (p.clipper_id is not null and c.status in ('active', 'paused', 'completed', 'settled'))
   );

-- BR-8.1 / BR-8.2: an approved clipper joins an open campaign by accepting the current
-- version of its instructions. The same command records acceptance of a later version.
create function public.cmd_campaign_join(p_campaign uuid, p_terms_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_clipper public.clipper_status;
  v_row public.campaigns;
  v_part public.campaign_participants;
  v_member boolean;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select k.status into v_clipper from public.clipper_profiles k where k.user_id = v_uid;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_clipper <> 'approved' then
    perform internal.fail('CLIPPER_NOT_APPROVED');   -- BR-8.1, BR-8.4
  end if;
  select * into v_row from public.campaigns c where c.id = p_campaign for share;
  select * into v_part from public.campaign_participants p where p.campaign_id = p_campaign and p.clipper_id = v_uid for update;
  v_member := v_part.id is not null and v_part.status = 'joined';
  if v_part.status = 'removed' then
    perform internal.fail('FORBIDDEN');
  end if;
  -- A campaign that is not open does not exist for someone who is not in it.
  if v_row.id is null or (not v_member and v_row.status <> 'active')
     or (v_member and v_row.status not in ('active', 'paused')) then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_row.ends_at <= now() or (v_row.submissions_closed_at is not null and not v_member) then
    perform internal.fail('CAMPAIGN_CLOSED');
  end if;
  if p_terms_version is distinct from v_row.current_terms_version then
    perform internal.fail('TERMS_OUTDATED');   -- the instructions changed while the page was open
  end if;

  if v_part.id is null then
    insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version, joined_at)
    values (p_campaign, v_uid, p_terms_version, clock_timestamp());
  else
    update public.campaign_participants
       set status = 'joined', accepted_terms_version = p_terms_version,
           joined_at = case when v_part.status = 'joined' then joined_at else clock_timestamp() end
     where id = v_part.id;
  end if;
  insert into public.campaign_stats (campaign_id, clippers_count, remaining)
  values (p_campaign, 1, 0)
  on conflict (campaign_id) do update
    set clippers_count = (select count(*) from public.campaign_participants p where p.campaign_id = p_campaign and p.status = 'joined'),
        updated_at = now();
  perform internal.audit_write('campaign.terms_accepted', 'campaign_participants', null, null,
    jsonb_build_object('campaign_id', p_campaign, 'version', p_terms_version,
                       'first_time', not v_member));
end $$;

create function public.cmd_campaign_leave(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  update public.campaign_participants set status = 'left'
   where campaign_id = p_campaign and clipper_id = v_uid and status = 'joined';
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  update public.campaign_stats
     set clippers_count = (select count(*) from public.campaign_participants p where p.campaign_id = p_campaign and p.status = 'joined'),
         updated_at = now()
   where campaign_id = p_campaign;
  perform internal.audit_write('campaign.left', 'campaign_participants', null, null, jsonb_build_object('campaign_id', p_campaign));
end $$;

-- The campaign manager takes a clipper out of a campaign; they cannot join it again. The
-- reason is kept on the participation (column added in migration 0017), where the clipper
-- reads it on their own row.
create function public.cmd_campaign_remove_participant(p_campaign uuid, p_clipper uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
  v_reason text := internal.required_reason(p_reason);
begin
  update public.campaign_participants set status = 'removed', removal_reason = v_reason
   where campaign_id = p_campaign and clipper_id = p_clipper and status <> 'removed';
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  update public.campaign_stats
     set clippers_count = (select count(*) from public.campaign_participants p where p.campaign_id = p_campaign and p.status = 'joined'),
         updated_at = now()
   where campaign_id = p_campaign;
  perform internal.audit_write('campaign.participant_removed', 'campaign_participants', null, null,
    jsonb_build_object('campaign_id', p_campaign, 'clipper_id', p_clipper, 'reason', v_reason));
  perform internal.notify(p_clipper, 'campaign.removed',
    'أُخرجت من الحملة: ' || v_row.code, 'You were removed from campaign: ' || v_row.code, null);
end $$;

-- ── Reading, where plain row access is not enough ──────────────────────────
-- Which campaign an audit row is about (as text), for the kinds of row a campaign's history
-- is built from. The index that finds a campaign's rows is made on this same function
-- (migration 0017), so the two cannot drift apart.
create function internal.audit_campaign(p_entity text, p_entity_id uuid, p_before jsonb, p_after jsonb) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_entity = 'campaigns' then p_entity_id::text
    when p_entity in ('campaign_assets', 'campaign_participants', 'funding_records')
      then coalesce(p_after ->> 'campaign_id', p_before ->> 'campaign_id')
  end
$$;

-- Who is shown a campaign's money: finance, the campaign manager, and the client's people
-- who may see billing. One rule for campaign_funding() and for the amounts in the timeline.
create function internal.can_see_funding(p_campaign uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select authz.has_agency_role('finance', 'campaign_manager') or authz.brand_campaign_with(p_campaign, 'view_billing')
$$;

-- The campaign's history, oldest first, with the name of whoever acted and on whose side,
-- so the client sees what the agency did on their behalf, and by whom (journey R5). For the
-- agency and the campaign's client; anyone else gets no rows.
--
-- It is read from the audit log, where every command leaves a row — changes of state too
-- (internal.campaign_transition writes one beside each state event) — in the order the rows
-- were written. `kind` says what happened, and which of the other columns are filled:
--   created                  to_status 'draft', on_behalf (the agency started it for the client)
--   state                    from_status, to_status, reason
--   draft_updated            —
--   content_added / content_removed / content_shown / content_hidden
--                            subject (the item's title, may be null), content_kind
--   terms_set                — (the figures are on the campaign itself)
--   instructions_published   terms_version, reason (the note written with the change)
--   pause_requested          reason
--   pause_request_dismissed  reason (what the request said)
--   submissions_closed       — (the set share of the budget was reached, BR-2.13)
--   funding_recorded         amount, simulated
--   funding_confirmed        amount (rewards + fee + VAT), simulated
--   funding_refunded         amount, simulated
--   participant_removed      reason; subject (the clipper's display name) for the agency only
--   settled                  — (a campaign cancelled while running, settled; it stays cancelled)
-- `amount` is filled only for a caller who may see campaign_funding(). `actor_side` is
-- 'agency', 'brand' or 'system', as it stood when the step was taken: it is written with
-- the audit row, so it does not change when someone later leaves the agency.
create function public.campaign_timeline(p_campaign uuid)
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
         p.full_name,
         case when s.actor_id is null then 'system'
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

-- Who is in a campaign, for the agency: name, state, accepted version.
create function public.campaign_participants_list(p_campaign uuid)
returns table (clipper_id uuid, display_name text, status public.participant_status,
               accepted_terms_version int, joined_at timestamptz, clipper_status public.clipper_status)
language sql stable security definer set search_path = '' as $$
  select p.clipper_id, k.display_name, p.status, p.accepted_terms_version, p.joined_at, k.status
    from public.campaign_participants p
    join public.clipper_profiles k on k.user_id = p.clipper_id
   where p.campaign_id = p_campaign and authz.is_agency()
   order by p.joined_at, p.clipper_id
$$;
