-- Clip Mode · 0017 · What the campaign screens need from records of earlier modules.
--
-- Migrations 0014–0016 hold the campaign module's own objects. This one holds the few
-- changes it needs in objects that earlier modules created, and — as the last migration —
-- the complete list of who may call what.
--
--   1. the audit log: the moment a row is written, and on whose side its author stood;
--   2. the index that finds a campaign's rows in the audit log (the campaign timeline);
--   3. versions of the instructions: one change is allowed, at approval;
--   4. the reason a clipper was removed from a campaign, on their participation;
--   5. the upload size limits reach the bucket when the setting changes;
--   6. session_context(): the client accounts of the caller that are suspended.

-- ── 1. The audit log ───────────────────────────────────────────────────────
-- A row is stamped with the moment it is written rather than the moment its transaction
-- began, so rows written one after another keep their order by time as well as by id.
alter table public.audit_log alter column at set default clock_timestamp();

-- On whose side a person stands: the agency's, a client's, or as a clipper.
create function internal.side_of(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when p_user is null then null
    when exists (select 1 from public.memberships m
                  where m.user_id = p_user and m.org_id = authz.agency_org()) then 'agency'
    when exists (select 1 from public.memberships m where m.user_id = p_user) then 'brand'
    when exists (select 1 from public.clipper_profiles k where k.user_id = p_user) then 'clipper'
  end
$$;

-- As before, plus: when the caller does not say in what role the actor acted, `actor_role`
-- records the side they stood on at that moment ('agency' | 'brand' | 'clipper'). Histories
-- shown to clients read it from here, so "the agency did this" stays true after the person
-- who did it has left the agency.
create or replace function internal.audit_write(
  p_action text,
  p_entity text,
  p_entity_id uuid default null,
  p_before jsonb default null,
  p_after jsonb default null,
  p_actor uuid default null,
  p_actor_role text default null
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := coalesce(p_actor, auth.uid());
  v_id bigint;
begin
  insert into public.audit_log (actor_id, actor_role, action, entity, entity_id, before, after, ip, user_agent, request_id)
  values (
    v_actor,
    coalesce(p_actor_role, internal.side_of(v_actor)),
    p_action, p_entity, p_entity_id, p_before, p_after,
    nullif(current_setting('clipmode.request_ip', true), '')::inet,
    nullif(current_setting('clipmode.user_agent', true), ''),
    nullif(current_setting('clipmode.request_id', true), '')
  )
  returning id into v_id;
  return v_id;
end $$;

-- ── 2. A campaign's rows in the audit log ──────────────────────────────────
-- campaign_timeline() asks for them with this same function, so it reads this index.
-- The index stores what the function answered when each row was written: a migration that
-- ever redefines internal.audit_campaign must rebuild it (reindex) in the same step.
create index audit_log_campaign
  on public.audit_log (internal.audit_campaign(entity, entity_id, before, after), id)
  where internal.audit_campaign(entity, entity_id, before, after) is not null;

-- ── 3. Versions of the instructions ────────────────────────────────────────
-- A version is never edited or deleted (BR-2.12), with one exception: while its campaign is
-- still in review, the snapshot of the commercial terms it carries may be replaced, which
-- cmd_campaign_approve does so that the approved version carries the approved prices.
-- Nobody can have accepted a version at that point. Everything else about a version, and
-- every version of a campaign that has left review, stays as it was written.
create function internal.campaign_terms_versions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if (to_jsonb(new) - 'terms') = (to_jsonb(old) - 'terms')
       and exists (select 1 from public.campaigns c where c.id = old.campaign_id and c.status = 'in_review') then
      return new;
    end if;
  end if;
  raise exception 'IMMUTABLE_RECORD'
    using detail = format('%s on %I.%I is not allowed; a version of the instructions is never edited',
                          tg_op, tg_table_schema, tg_table_name),
          errcode = 'P0001';
end $$;
drop trigger campaign_terms_versions_immutable on public.campaign_terms_versions;
create trigger campaign_terms_versions_immutable before update or delete on public.campaign_terms_versions
  for each row execute function internal.campaign_terms_versions_guard();

-- ── 4. Why a clipper was removed ───────────────────────────────────────────
-- Written by cmd_campaign_remove_participant. The clipper reads it on their own row, which
-- the existing policy already lets them see; so do the agency and the campaign's client.
alter table public.campaign_participants add column removal_reason text;

-- ── 5. The upload limits and the bucket ────────────────────────────────────
-- Whenever the setting `upload_limits_mb` is written, changed or removed, the bucket's own
-- size limit follows (internal.upload_bucket_sync, migration 0014).
create function internal.settings_sync_upload_bucket() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (tg_op <> 'DELETE' and new.key = 'upload_limits_mb') or (tg_op <> 'INSERT' and old.key = 'upload_limits_mb') then
    perform internal.upload_bucket_sync();
  end if;
  return null;
end $$;
create trigger settings_upload_limits after insert or update or delete on public.settings
  for each row execute function internal.settings_sync_upload_bucket();

-- ── 6. session_context() ───────────────────────────────────────────────────
-- As in migration 0012, plus `suspended_brands`: the client accounts the caller belongs to
-- that are suspended. They are not in `brands` (a suspended account opens no dashboard), so
-- without this the application cannot tell "your account is suspended" from "you have no
-- account".
create or replace function public.session_context() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_user record;
  v_profile public.profiles;
  v_agency public.member_role[];
  v_session uuid;
  v_last timestamptz;
  v_limit int;
  v_expired boolean := false;
  v_aal2 boolean := coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
  v_enrolled boolean;
begin
  if v_uid is null then
    return null;
  end if;
  v_enrolled := authz._mfa_enrolled();
  select u.email, u.email_confirmed_at into v_user from auth.users u where u.id = v_uid;
  if not found then
    return null;
  end if;
  select * into v_profile from public.profiles p where p.id = v_uid;

  select coalesce(
    (select m.roles from public.memberships m join public.organizations o on o.id = m.org_id
      where m.user_id = v_uid and o.type = 'agency' and o.status = 'active'),
    '{}'::public.member_role[]) into v_agency;

  begin
    v_session := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  exception when others then
    v_session := null;
  end;
  if v_session is not null then
    v_limit := internal.session_idle_minutes(v_uid);
    select s.last_seen_at into v_last from public.session_activity s
     where s.session_id = v_session and s.user_id = v_uid for update;
    if not found then
      insert into public.session_activity (session_id, user_id) values (v_session, v_uid)
      on conflict (session_id) do nothing;
    elsif v_last < now() - make_interval(mins => v_limit) then
      v_expired := true;
    elsif v_last < now() - interval '1 minute' then
      update public.session_activity set last_seen_at = now() where session_id = v_session;
    end if;
  end if;

  return jsonb_build_object(
    'user_id', v_uid,
    'email', v_user.email,
    'email_confirmed', v_user.email_confirmed_at is not null,
    'has_profile', v_profile.id is not null,
    'full_name', v_profile.full_name,
    'locale', v_profile.locale,
    'status', v_profile.status,
    'aal', coalesce(auth.jwt() ->> 'aal', 'aal1'),
    'agency_roles', to_jsonb(v_agency),
    'mfa_enrolled', v_enrolled,
    -- Mandatory for agency staff; for everyone else, required once they have switched it on.
    'mfa_required', not v_aal2 and (cardinality(v_agency) > 0 or v_enrolled),
    'session_expired', v_expired,
    'brands', coalesce((
      select jsonb_agg(jsonb_build_object(
               'org_id', o.id, 'name_ar', o.name_ar, 'name_en', o.name_en,
               'roles', to_jsonb(m.roles), 'permissions', m.permissions) order by o.created_at)
        from public.memberships m join public.organizations o on o.id = m.org_id
       where m.user_id = v_uid and o.type = 'brand' and o.status = 'active'), '[]'::jsonb),
    'suspended_brands', coalesce((
      select jsonb_agg(jsonb_build_object('org_id', o.id, 'name_ar', o.name_ar, 'name_en', o.name_en)
                       order by o.created_at)
        from public.memberships m join public.organizations o on o.id = m.org_id
       where m.user_id = v_uid and o.type = 'brand' and o.status = 'suspended'), '[]'::jsonb),
    'clipper', (select jsonb_build_object('status', c.status, 'display_name', c.display_name)
                  from public.clipper_profiles c where c.user_id = v_uid)
  );
end $$;

-- ── Who may call what ──────────────────────────────────────────────────────
-- The whole list, restated: a migration that adds or replaces a function ends with it.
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
  public.cmd_funding_confirm(uuid)
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text),
  public.cmd_file_attest(text, text, text, bigint),
  public.cmd_file_release(text, text),
  public.upload_orphans(interval),
  public.cmd_run_due_campaigns()
to service_role;
