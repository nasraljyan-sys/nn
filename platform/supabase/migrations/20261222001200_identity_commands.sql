-- Clip Mode · 0012 · Accounts, teams, invitations, sessions and request limits.
--
-- Every function here is a command: the only way the application changes these tables.
-- Each one decides for itself who the caller is and what they may do. It trusts nothing
-- the application sends about identity or role (SECURITY-PLAN §3.2).
--
-- Errors are raised with a stable code as the message (FORBIDDEN, LAST_OWNER, ...);
-- the application translates the code, never the database text.

insert into public.settings (key, value) values
  ('session_idle_minutes_agency', '720'),     -- 12 hours (SECURITY-PLAN §3.1)
  ('session_idle_minutes_other',  '43200'),   -- 30 days
  ('invite_ttl_days',             '7'),
  ('reauth_window_minutes',       '15');

update public.settings
   set value = value || '{"password_reset":{"max":5,"window_minutes":15},"sign_up":{"max":10,"window_minutes":60},"mfa_verify":{"max":5,"window_minutes":15}}'::jsonb
 where key = 'rate_limits';


create function internal.fail(p_code text, p_detail text default null) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception '%', p_code using detail = coalesce(p_detail, '');
end $$;

-- The caller's verified email, or an error when there is no confirmed session.
create function internal.confirmed_email() returns extensions.citext
language plpgsql stable security definer set search_path = '' as $$
declare
  v_email text;
  v_confirmed timestamptz;
begin
  if auth.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select u.email, u.email_confirmed_at into v_email, v_confirmed from auth.users u where u.id = auth.uid();
  if v_email is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if v_confirmed is null then
    perform internal.fail('EMAIL_NOT_CONFIRMED');
  end if;
  return v_email::extensions.citext;
end $$;

create function internal.clean_name(p_value text, p_max int) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := btrim(regexp_replace(coalesce(p_value, ''), '\s+', ' ', 'g'));
begin
  if length(v) < 1 or length(v) > p_max then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  return v;
end $$;


-- Everything the application needs to know about the caller, in one call:
-- who they are, which panels they may open, whether a second step is still required,
-- and whether this session has been idle for too long.
create function public.session_context() returns jsonb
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
    'clipper', (select jsonb_build_object('status', c.status, 'display_name', c.display_name)
                  from public.clipper_profiles c where c.user_id = v_uid)
  );
end $$;

-- ── Sign-up ────────────────────────────────────────────────────────────────
-- Called once, after the email is confirmed. Creates the profile and either the brand
-- organisation with its owner, or the clipper profile in status `applied`.
-- Calling it again changes nothing.
create function public.cmd_complete_signup(
  p_kind      text,
  p_full_name text,
  p_org_name  text default null,
  p_locale    text default 'ar'
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email extensions.citext := internal.confirmed_email();
  v_name text;
  v_org uuid;
begin
  if exists (select 1 from public.profiles p where p.id = v_uid) then
    return public.session_context();
  end if;
  if p_kind not in ('brand', 'clipper') or p_locale not in ('ar', 'en') then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  v_name := internal.clean_name(p_full_name, 120);

  if p_kind = 'clipper'
     and coalesce((select s.value #>> '{}' from public.settings s where s.key = 'clipper_signup'), 'application')
         <> 'application' then
    perform internal.fail('SIGNUP_CLOSED');
  end if;

  insert into public.profiles (id, full_name, locale) values (v_uid, v_name, p_locale);

  if p_kind = 'brand' then
    insert into public.organizations (type, name_ar, billing_email)
    values ('brand', internal.clean_name(p_org_name, 160), v_email)
    returning id into v_org;
    insert into public.memberships (user_id, org_id, roles) values (v_uid, v_org, '{brand_owner}');
    perform internal.audit_write('account.brand_created', 'organizations', v_org, null,
                                 jsonb_build_object('owner', v_uid));
  else
    insert into public.clipper_profiles (user_id, display_name) values (v_uid, left(v_name, 80));
    perform internal.audit_write('account.clipper_applied', 'clipper_profiles', v_uid, null, null);
  end if;
  return public.session_context();
end $$;

create function public.cmd_update_profile(p_full_name text, p_locale text, p_phone text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if p_locale not in ('ar', 'en') or (v_phone is not null and v_phone !~ '^\+?[0-9 ]{6,20}$') then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  update public.profiles
     set full_name = internal.clean_name(p_full_name, 120), locale = p_locale, phone = v_phone
   where id = v_uid;
  return public.session_context();
end $$;

-- What the sign-up pages need to know before anyone is signed in. Nothing else about the
-- settings is public.
create function public.signup_options() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'clipper_signup',
    coalesce((select s.value #>> '{}' from public.settings s where s.key = 'clipper_signup'), 'application'))
$$;

-- ── Teams and invitations ──────────────────────────────────────────────────
create function internal.sha256_hex(p_value text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(p_value, 'sha256'), 'hex')
$$;

create function internal.valid_permissions(p_permissions jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_permissions) = 'object'
     and not exists (
       select 1 from jsonb_each(p_permissions) e
        where e.key not in ('request_campaign', 'review_clips', 'view_billing', 'manage_team')
           or jsonb_typeof(e.value) <> 'boolean')
$$;

-- May the caller decide who is in this organisation, and with which roles?
--   agency team : the agency owner only, with a recent proof of identity
--   brand team  : that brand's owner, or the agency (owner, campaign manager) on its behalf (D3)
-- Returns 'full' or raises. `p_allow_delegate` additionally lets a brand member holding
-- `manage_team` through, as 'delegate': they may invite plain members and nothing more.
create function internal.team_authority(p_org uuid, p_allow_delegate boolean default false) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_type public.org_type;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select o.type into v_type from public.organizations o where o.id = p_org and o.status = 'active';
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;

  if v_type = 'agency' then
    if not authz.is_owner() then
      perform internal.fail('FORBIDDEN');
    end if;
    if not authz.recent_auth(make_interval(mins => internal.setting_int('reauth_window_minutes', 15))) then
      perform internal.fail('REAUTH_REQUIRED');
    end if;
    return 'full';
  end if;

  if authz.is_brand_owner(p_org) or authz.has_agency_role('campaign_manager') then
    return 'full';
  end if;
  if p_allow_delegate and p_org = any (authz.brand_orgs_with('manage_team')) then
    return 'delegate';
  end if;
  -- Not a member at all: the organisation does not exist as far as the caller can tell.
  if not (p_org = any (authz.brand_orgs()) or authz.is_agency()) then
    perform internal.fail('NOT_FOUND');
  end if;
  perform internal.fail('FORBIDDEN');
  return null;
end $$;

create function internal.check_roles_for_org(p_org uuid, p_roles public.member_role[], p_permissions jsonb)
returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_type public.org_type;
  v_brand public.member_role[] := array['brand_owner', 'brand_member']::public.member_role[];
begin
  select o.type into v_type from public.organizations o where o.id = p_org;
  if p_roles is null or cardinality(p_roles) < 1 or not internal.valid_permissions(coalesce(p_permissions, '{}'::jsonb)) then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if (v_type = 'brand' and not (p_roles <@ v_brand)) or (v_type = 'agency' and p_roles && v_brand) then
    perform internal.fail('ROLE_ORG_MISMATCH');
  end if;
  if v_type = 'agency' and coalesce(p_permissions, '{}'::jsonb) <> '{}'::jsonb then
    perform internal.fail('VALIDATION_FAILED');
  end if;
end $$;

-- Creates an invitation and returns the one-time token. Only its hash is stored, so the
-- token can be shown exactly once: here.
create function public.cmd_invite_member(
  p_org_id      uuid,
  p_email       text,
  p_roles       public.member_role[],
  p_permissions jsonb default '{}'::jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_authority text := internal.team_authority(p_org_id, true);
  v_email extensions.citext := lower(btrim(coalesce(p_email, '')))::extensions.citext;
  v_permissions jsonb := coalesce(p_permissions, '{}'::jsonb);
  v_token text;
  v_id uuid;
  v_expires timestamptz := now() + make_interval(days => internal.setting_int('invite_ttl_days', 7));
  v_is_agency boolean;
begin
  if v_email::text !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email::text) > 254 then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  perform internal.check_roles_for_org(p_org_id, p_roles, v_permissions);

  if v_authority = 'delegate' then
    -- A delegate invites plain members, and cannot hand out more than they hold themselves.
    if p_roles <> array['brand_member']::public.member_role[] or exists (
         select 1 from jsonb_each(v_permissions) e
          where e.value = 'true'::jsonb
            and not (p_org_id = any (authz.brand_orgs_with(e.key)))) then
      perform internal.fail('FORBIDDEN');
    end if;
  end if;

  select o.type = 'agency' into v_is_agency from public.organizations o where o.id = p_org_id;
  if exists (select 1 from auth.users u join public.memberships m on m.user_id = u.id
              where lower(u.email) = v_email::text and m.org_id = p_org_id) then
    perform internal.fail('ALREADY_MEMBER');
  end if;
  if v_is_agency and exists (select 1 from auth.users u join public.clipper_profiles c on c.user_id = u.id
                              where lower(u.email) = v_email::text) then
    perform internal.fail('CLIPPER_CANNOT_BE_STAFF');   -- BR-1.3
  end if;

  -- A new invitation replaces any earlier one still pending for the same person.
  update public.invitations set expires_at = now()
   where org_id = p_org_id and lower(email::text) = v_email::text and accepted_at is null and expires_at > now();

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.invitations (org_id, email, roles, permissions, token_hash, expires_at, invited_by)
  values (p_org_id, v_email, p_roles, v_permissions, internal.sha256_hex(v_token), v_expires, authz.uid())
  returning id into v_id;

  perform internal.audit_write('team.invited', 'invitations', v_id, null,
    jsonb_build_object('org_id', p_org_id, 'email', v_email, 'roles', p_roles, 'permissions', v_permissions));
  return jsonb_build_object('invitation_id', v_id, 'token', v_token, 'expires_at', v_expires);
end $$;

create function public.cmd_revoke_invite(p_invitation_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitations;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_inv from public.invitations i where i.id = p_invitation_id for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  perform internal.team_authority(v_inv.org_id);
  if v_inv.accepted_at is not null then
    perform internal.fail('INVITE_INVALID');
  end if;
  update public.invitations set expires_at = least(expires_at, now()) where id = p_invitation_id;
  perform internal.audit_write('team.invite_revoked', 'invitations', p_invitation_id, null, null);
end $$;

-- What the invitation page shows before the person signs in. Any token that cannot be
-- used (unknown, expired, already used) gives the same empty answer.
create function public.invite_preview(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'org_name_ar', o.name_ar, 'org_name_en', o.name_en, 'org_type', o.type,
           'email', i.email, 'roles', to_jsonb(i.roles), 'expires_at', i.expires_at)
    from public.invitations i join public.organizations o on o.id = i.org_id
   where i.token_hash = internal.sha256_hex(coalesce(p_token, ''))
     and i.accepted_at is null and i.expires_at > now() and o.status = 'active'
$$;

create function public.cmd_accept_invite(p_token text, p_full_name text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email extensions.citext := internal.confirmed_email();
  v_inv public.invitations;
  v_type public.org_type;
  v_membership uuid;
begin
  select * into v_inv from public.invitations i
   where i.token_hash = internal.sha256_hex(coalesce(p_token, '')) for update;
  if not found or v_inv.accepted_at is not null or v_inv.expires_at <= now() then
    perform internal.fail('INVITE_INVALID');
  end if;
  if lower(v_inv.email::text) <> lower(v_email::text) then
    perform internal.fail('INVITE_EMAIL_MISMATCH');
  end if;
  select o.type into v_type from public.organizations o where o.id = v_inv.org_id and o.status = 'active';
  if not found then
    perform internal.fail('INVITE_INVALID');
  end if;

  if not exists (select 1 from public.profiles p where p.id = v_uid) then
    insert into public.profiles (id, full_name) values (v_uid, internal.clean_name(p_full_name, 120));
  elsif not exists (select 1 from public.profiles p where p.id = v_uid and p.status = 'active') then
    perform internal.fail('FORBIDDEN');
  end if;
  if v_type = 'agency' and exists (select 1 from public.clipper_profiles c where c.user_id = v_uid) then
    perform internal.fail('CLIPPER_CANNOT_BE_STAFF');   -- BR-1.3
  end if;
  if exists (select 1 from public.memberships m where m.user_id = v_uid and m.org_id = v_inv.org_id) then
    perform internal.fail('ALREADY_MEMBER');
  end if;

  insert into public.memberships (user_id, org_id, roles, permissions)
  values (v_uid, v_inv.org_id, v_inv.roles, v_inv.permissions)
  returning id into v_membership;
  update public.invitations set accepted_at = now() where id = v_inv.id;

  perform internal.audit_write('team.invite_accepted', 'memberships', v_membership, null,
    jsonb_build_object('org_id', v_inv.org_id, 'roles', v_inv.roles, 'invited_by', v_inv.invited_by));
  return public.session_context();
end $$;

-- An organisation never ends up without an owner.
create function internal.assert_owner_remains(p_org uuid, p_membership uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Lock the team so that two owners cannot remove each other at the same moment.
  perform 1 from public.memberships m where m.org_id = p_org order by m.id for update;
  if not exists (
    select 1 from public.memberships m
     where m.org_id = p_org and m.id <> p_membership
       and m.roles && array['agency_owner', 'brand_owner']::public.member_role[]) then
    perform internal.fail('LAST_OWNER');
  end if;
end $$;

create function public.cmd_update_member(
  p_membership_id uuid,
  p_roles         public.member_role[],
  p_permissions   jsonb default '{}'::jsonb
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.memberships;
  v_owner_roles public.member_role[] := array['agency_owner', 'brand_owner']::public.member_role[];
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_old from public.memberships m where m.id = p_membership_id;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  perform internal.team_authority(v_old.org_id);
  perform internal.check_roles_for_org(v_old.org_id, p_roles, p_permissions);
  if v_old.roles && v_owner_roles and not (p_roles && v_owner_roles) then
    perform internal.assert_owner_remains(v_old.org_id, v_old.id);
  end if;

  update public.memberships
     set roles = p_roles, permissions = coalesce(p_permissions, '{}'::jsonb)
   where id = p_membership_id;
  perform internal.audit_write('team.member_updated', 'memberships', p_membership_id,
    jsonb_build_object('roles', v_old.roles, 'permissions', v_old.permissions),
    jsonb_build_object('roles', p_roles, 'permissions', coalesce(p_permissions, '{}'::jsonb)));
end $$;

create function public.cmd_remove_member(p_membership_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.memberships;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_old from public.memberships m where m.id = p_membership_id;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  perform internal.team_authority(v_old.org_id);
  if v_old.roles && array['agency_owner', 'brand_owner']::public.member_role[] then
    perform internal.assert_owner_remains(v_old.org_id, v_old.id);
  end if;

  delete from public.memberships where id = p_membership_id;
  perform internal.audit_write('team.member_removed', 'memberships', p_membership_id,
    jsonb_build_object('user_id', v_old.user_id, 'org_id', v_old.org_id, 'roles', v_old.roles), null);
end $$;

-- The team page: names and emails of the people in one organisation.
-- Profiles are otherwise private to their owner and to the agency.
create function public.team_members(p_org_id uuid)
returns table (membership_id uuid, user_id uuid, full_name text, email text,
               roles public.member_role[], permissions jsonb, joined_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if not (
    authz.is_owner()
    or (authz.is_agency() and p_org_id = authz.agency_org())
    or (authz.has_agency_role('campaign_manager') and p_org_id <> authz.agency_org())
    or p_org_id = any (authz.brand_orgs())
  ) then
    perform internal.fail('NOT_FOUND');
  end if;
  return query
    select m.id, m.user_id, p.full_name, u.email::text, m.roles, m.permissions, m.created_at
      from public.memberships m
      join public.profiles p on p.id = m.user_id
      join auth.users u on u.id = m.user_id
     where m.org_id = p_org_id
     order by m.created_at;
end $$;

-- ── Request limits ─────────────────────────────────────────────────────────
-- Counts attempts per (action, subject) inside a sliding window. The subject (an email
-- with an address, a user id) is stored only as a hash. Limits are settings.
-- Called by the application server before the action it protects; never from a browser.
create table public.rate_limit_events (
  id           bigint generated always as identity primary key,
  bucket       text not null,
  subject_hash text not null,
  at           timestamptz not null default now()
);
create index rate_limit_events_lookup on public.rate_limit_events (bucket, subject_hash, at desc);
alter table public.rate_limit_events enable row level security;

create function public.cmd_rate_limit(p_bucket text, p_subject text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_rule jsonb;
  v_max int;
  v_window interval;
  v_hash text := internal.sha256_hex(coalesce(p_subject, ''));
  v_count int;
  v_oldest timestamptz;
begin
  select s.value -> p_bucket into v_rule from public.settings s where s.key = 'rate_limits';
  if v_rule is null or coalesce(p_subject, '') = '' then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  v_max := (v_rule ->> 'max')::int;
  v_window := make_interval(mins => (v_rule ->> 'window_minutes')::int);

  -- One caller at a time per subject, so concurrent attempts cannot all slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended(p_bucket || ':' || v_hash, 0));
  delete from public.rate_limit_events e
   where e.bucket = p_bucket and e.subject_hash = v_hash and e.at <= now() - v_window;
  select count(*), min(e.at) into v_count, v_oldest from public.rate_limit_events e
   where e.bucket = p_bucket and e.subject_hash = v_hash;

  if v_count >= v_max then
    return jsonb_build_object('allowed', false,
      'retry_after_seconds', greatest(1, ceil(extract(epoch from (v_oldest + v_window - now())))::int));
  end if;
  insert into public.rate_limit_events (bucket, subject_hash) values (p_bucket, v_hash);
  return jsonb_build_object('allowed', true, 'remaining', v_max - v_count - 1);
end $$;

-- ── First owner ────────────────────────────────────────────────────────────
-- The agency owner cannot be invited by anyone: there is nobody above them. The person
-- running the installation grants the role once, from a database console
-- (`npm run owner:grant -- email`). Not reachable through the API.
create function internal.grant_agency_owner(p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user record;
  v_org uuid := authz.agency_org();
  v_membership uuid;
begin
  select u.id, u.email, u.email_confirmed_at, u.raw_user_meta_data into v_user
    from auth.users u where lower(u.email) = lower(btrim(p_email));
  if not found then
    raise exception 'No account with this email. The person signs up first.';
  end if;
  if v_user.email_confirmed_at is null then
    raise exception 'This account has not confirmed its email yet.';
  end if;
  insert into public.profiles (id, full_name)
  values (v_user.id, left(coalesce(nullif(btrim(v_user.raw_user_meta_data ->> 'full_name'), ''),
                                   split_part(v_user.email, '@', 1)), 120))
  on conflict (id) do nothing;

  insert into public.memberships (user_id, org_id, roles) values (v_user.id, v_org, '{agency_owner}')
  on conflict (user_id, org_id) do update
    set roles = (select array_agg(distinct r) from unnest(public.memberships.roles || excluded.roles) r)
  returning id into v_membership;

  perform internal.audit_write('team.owner_granted', 'memberships', v_membership, null,
    jsonb_build_object('user_id', v_user.id, 'by', 'installation console'), v_user.id, 'installation');
  return v_membership;
end $$;

-- ── Who may call what ──────────────────────────────────────────────────────
-- New tables above start closed (default privileges, 0008) and get no grant: they are
-- written and read by the functions in this file only.
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;

grant execute on function
  public.session_context(),
  public.cmd_complete_signup(text, text, text, text),
  public.cmd_update_profile(text, text, text),
  public.cmd_invite_member(uuid, text, public.member_role[], jsonb),
  public.cmd_revoke_invite(uuid),
  public.cmd_accept_invite(text, text),
  public.cmd_update_member(uuid, public.member_role[], jsonb),
  public.cmd_remove_member(uuid),
  public.team_members(uuid)
to authenticated;
-- The invitation page is opened before signing in.
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
-- Request limits are counted by the application server only.
grant execute on function public.cmd_rate_limit(text, text) to service_role;
