-- Clip Mode · 0010 · Authorisation helpers.
--
-- Every access policy and every command asks the same small set of questions:
-- who is calling, which agency roles do they hold, which brands do they belong to,
-- are they a clipper. The answers live here, in one place.
--
-- The functions are SECURITY DEFINER so that a policy on table A can look at
-- memberships without tripping over the policy on memberships. They take no identity
-- from the caller: everything comes from the verified token (auth.uid(), auth.jwt()).
--
-- The `authz` schema is not exposed through the Data API.

create schema authz;
revoke all on schema authz from public;
grant usage on schema authz to authenticated, service_role;

create function internal.setting_int(p_key text, p_default int) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select case when jsonb_typeof(s.value) = 'number' then (s.value #>> '{}')::int end
       from public.settings s where s.key = p_key),
    p_default)
$$;

-- ── Sessions ───────────────────────────────────────────────────────────────
-- One row per login session, so that an idle session can be ended on the server:
-- 12 hours for agency staff, 30 days for everyone else.
create table public.session_activity (
  session_id   uuid primary key,
  user_id      uuid not null,
  last_seen_at timestamptz not null default now(),
  created_at   timestamptz not null default now()
);
create index session_activity_user on public.session_activity (user_id);
alter table public.session_activity enable row level security;

-- How long a session may stay idle: 12 hours for agency staff, 30 days for everyone else
-- (SECURITY-PLAN §3.1). Both are settings.
create function internal.session_idle_minutes(p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select case when exists (
           select 1 from public.memberships m join public.organizations o on o.id = m.org_id
            where m.user_id = p_user and o.type = 'agency' and o.status = 'active')
         then internal.setting_int('session_idle_minutes_agency', 720)
         else internal.setting_int('session_idle_minutes_other', 43200) end
$$;

-- Has this session been left idle for longer than allowed? Activity is recorded by
-- public.session_context(), which the application calls on every page.
create function authz._session_idle() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.session_activity s
     where s.session_id = (
             select case when j.sid ~ '^[0-9a-fA-F-]{36}$' then j.sid::uuid end
               from (select auth.jwt() ->> 'session_id' as sid) j)
       and s.user_id = auth.uid()
       and s.last_seen_at < now() - make_interval(mins => internal.session_idle_minutes(s.user_id)))
$$;

-- Two-step verification done in this session (SECURITY-PLAN §3.1).
create function authz.aal2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

-- Has the caller switched on two-step verification for their account?
create function authz._mfa_enrolled() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;

-- The caller's id, but only while their profile exists and is active.
-- A suspended or deactivated person holds a valid token and still gets nothing.
-- Neither does a session that skipped the second step on an account that has one
-- (a stolen password alone opens nothing), nor a session left idle for too long.
create function authz.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.profiles p
   where p.id = auth.uid() and p.status = 'active'
     and (authz.aal2() or not authz._mfa_enrolled())
     and not authz._session_idle()
$$;

create function authz.agency_org() returns uuid
language sql stable security definer set search_path = '' as $$
  select o.id from public.organizations o where o.type = 'agency'
$$;

-- Agency roles held by the caller, whatever the strength of the session.
-- Not granted to end users: it exists for session_context() and the helpers below.
create function authz._agency_roles_raw() returns public.member_role[]
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select m.roles
       from public.memberships m
       join public.organizations o on o.id = m.org_id
      where m.user_id = authz.uid() and o.type = 'agency' and o.status = 'active'),
    '{}'::public.member_role[])
$$;

-- Agency roles that count. Two-step verification is mandatory for every agency role, and
-- it is enforced here rather than in the interface: a session without it has no agency
-- role at all, including when it calls the database directly.
create function authz.agency_roles() returns public.member_role[]
language sql stable security definer set search_path = '' as $$
  select case when authz.aal2() then authz._agency_roles_raw() else '{}'::public.member_role[] end
$$;

create function authz.is_agency() returns boolean
language sql stable security definer set search_path = '' as $$
  select cardinality(authz.agency_roles()) > 0
$$;

create function authz.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select 'agency_owner' = any (authz.agency_roles())
$$;

-- True when the caller holds any of the listed roles. The agency owner holds them all (BR-1).
create function authz.has_agency_role(variadic p_roles public.member_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select authz.agency_roles() && (p_roles || 'agency_owner'::public.member_role)
$$;

-- Brand organisations the caller belongs to.
create function authz.brand_orgs() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.org_id), '{}'::uuid[])
    from public.memberships m
    join public.organizations o on o.id = m.org_id
   where m.user_id = authz.uid() and o.type = 'brand' and o.status = 'active'
$$;

-- Brand organisations where the caller is the owner or was given `p_permission`.
create function authz.brand_orgs_with(p_permission text) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.org_id), '{}'::uuid[])
    from public.memberships m
    join public.organizations o on o.id = m.org_id
   where m.user_id = authz.uid() and o.type = 'brand' and o.status = 'active'
     and ('brand_owner' = any (m.roles) or (m.permissions ->> p_permission) = 'true')
$$;

create function authz.is_brand_owner(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
      join public.organizations o on o.id = m.org_id
     where m.user_id = authz.uid() and m.org_id = p_org and o.type = 'brand' and o.status = 'active'
       and 'brand_owner' = any (m.roles))
$$;

-- The caller's clipper id (equal to their user id) when they have a clipper profile.
create function authz.clipper_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select c.user_id from public.clipper_profiles c where c.user_id = authz.uid()
$$;

create function authz.clipper_approved() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.clipper_profiles c where c.user_id = authz.uid() and c.status = 'approved')
$$;

-- Does this campaign belong to one of the caller's brands?
create function authz.brand_campaign(p_campaign uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.campaigns c where c.id = p_campaign and c.org_id = any (authz.brand_orgs()))
$$;

create function authz.brand_campaign_with(p_campaign uuid, p_permission text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.campaigns c
     where c.id = p_campaign and c.org_id = any (authz.brand_orgs_with(p_permission)))
$$;

-- Has the caller, as a clipper, joined this campaign (now or in the past)?
create function authz.clipper_in_campaign(p_campaign uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.campaign_participants p
     where p.campaign_id = p_campaign and p.clipper_id = authz.uid())
$$;

-- A clip is visible to the clipper who submitted it and to the brand that owns its campaign.
create function authz.clip_visible(p_clip uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.clips c
     where c.id = p_clip
       and (c.clipper_id = authz.uid()
            or exists (select 1 from public.campaigns k
                        where k.id = c.campaign_id and k.org_id = any (authz.brand_orgs()))))
$$;

-- When did the caller last prove who they are (password or second step)?
-- Sensitive commands ask for a recent proof (SECURITY-PLAN §3.1, "re-verification").
create function authz.recent_auth(p_max_age interval) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(
    (select max((e ->> 'timestamp')::bigint)
       from jsonb_array_elements(
              case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) e
      where jsonb_typeof(e) = 'object' and (e ->> 'timestamp') ~ '^[0-9]+$'),
    0) >= extract(epoch from now() - p_max_age)
$$;

-- BR-1.3: nobody is both agency staff and a clipper.
create function internal.clipper_is_not_staff() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.memberships m join public.organizations o on o.id = m.org_id
              where m.user_id = new.user_id and o.type = 'agency') then
    raise exception 'STAFF_CANNOT_BE_CLIPPER';
  end if;
  return new;
end $$;
create trigger clipper_profiles_not_staff before insert on public.clipper_profiles
  for each row execute function internal.clipper_is_not_staff();

create function internal.staff_is_not_clipper() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.organizations o where o.id = new.org_id and o.type = 'agency')
     and exists (select 1 from public.clipper_profiles c where c.user_id = new.user_id) then
    raise exception 'CLIPPER_CANNOT_BE_STAFF';
  end if;
  return new;
end $$;
create trigger memberships_not_clipper before insert on public.memberships
  for each row execute function internal.staff_is_not_clipper();

-- Only what the policies need is callable by signed-in users.
revoke all on all functions in schema authz from public, anon, authenticated;
grant execute on function
  authz.uid(), authz.aal2(), authz.agency_org(), authz.agency_roles(), authz.is_agency(), authz.is_owner(),
  authz.has_agency_role(public.member_role[]), authz.brand_orgs(), authz.brand_orgs_with(text),
  authz.is_brand_owner(uuid), authz.clipper_id(), authz.clipper_approved(), authz.brand_campaign(uuid),
  authz.brand_campaign_with(uuid, text), authz.clipper_in_campaign(uuid), authz.clip_visible(uuid),
  authz.recent_auth(interval)
to authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
