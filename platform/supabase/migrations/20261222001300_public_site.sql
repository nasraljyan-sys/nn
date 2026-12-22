-- Clip Mode · 0013 · The public site's two forms.
--
--   1. Campaign requests and contact messages from visitors who have no account yet
--      (`inquiries`). The agency follows each one up by hand: Clip Mode is an agency, not a
--      self-service marketplace (decision D1), and a first conversation precedes a campaign.
--   2. The clipper's application details (`clipper_applications`, created in 0002), which the
--      community team reads when deciding whether to approve the clipper.
--
-- Visitors write nothing directly. The application server validates the form, counts the
-- attempt, and calls `cmd_submit_inquiry` with the server key; nothing in this file is
-- callable with the public key alone.

create type public.inquiry_kind as enum ('campaign', 'contact');
create type public.inquiry_status as enum ('new', 'in_progress', 'closed');

create table public.inquiries (
  id          uuid primary key default gen_random_uuid(),
  kind        public.inquiry_kind not null,
  full_name   text not null check (length(btrim(full_name)) between 1 and 120),
  email       extensions.citext not null check (length(email) between 3 and 254),
  phone       text check (phone is null or phone ~ '^\+?[0-9 ]{6,20}$'),
  org_name    text check (org_name is null or length(btrim(org_name)) between 1 and 160),
  -- What the form asked: goal, platforms, budget range, content link, message.
  details     jsonb not null default '{}'::jsonb,
  locale      text not null default 'ar' check (locale in ('ar', 'en')),
  status      public.inquiry_status not null default 'new',
  handled_by  uuid references public.profiles (id),
  handled_at  timestamptz,
  note        text check (note is null or length(note) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index inquiries_status on public.inquiries (status, created_at desc);
create trigger inquiries_updated_at before update on public.inquiries
  for each row execute function internal.set_updated_at();
alter table public.inquiries enable row level security;

-- Read by the people who follow requests up; by nobody else.
grant select on public.inquiries to authenticated;
create policy inquiries_read on public.inquiries for select to authenticated using (
  (select authz.has_agency_role('agency_owner', 'campaign_manager', 'community'))
);

insert into public.settings (key, value) values
  ('clipper_min_age', '18');   -- declared by the applicant; the figure is a setting (open question Q-age)

update public.settings
   set value = value || '{"inquiry":{"max":5,"window_minutes":60}}'::jsonb
 where key = 'rate_limits';

create function internal.clean_text(p_value text, p_max int) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := nullif(btrim(coalesce(p_value, '')), '');
begin
  if v is not null and length(v) > p_max then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  return v;
end $$;

create function internal.is_http_url(p_value text) returns boolean
language sql immutable set search_path = '' as $$
  select p_value ~* '^https?://[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:[0-9]{2,5})?(/[^\s]*)?$' and length(p_value) <= 500
$$;

-- ── A visitor's request ────────────────────────────────────────────────────
-- Called by the application server only (service_role). The same request sent twice within
-- ten minutes is stored once.
create function public.cmd_submit_inquiry(
  p_kind      text,
  p_full_name text,
  p_email     text,
  p_phone     text,
  p_org_name  text,
  p_details   jsonb,
  p_locale    text default 'ar'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
  v_details jsonb := '{}'::jsonb;
  v_platforms jsonb;
  v_value text;
  v_key text;
  v_id uuid;
begin
  if p_kind not in ('campaign', 'contact') or p_locale not in ('ar', 'en')
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254
     or (v_phone is not null and v_phone !~ '^\+?[0-9 ]{6,20}$')
     or jsonb_typeof(coalesce(p_details, '{}'::jsonb)) <> 'object' then
    perform internal.fail('VALIDATION_FAILED');
  end if;

  -- Only the known answers are kept, each within its length.
  foreach v_key in array array['goal', 'budget_range', 'message', 'content_url', 'subject'] loop
    v_value := internal.clean_text(p_details ->> v_key, case v_key when 'message' then 2000 when 'goal' then 1000 else 500 end);
    if v_value is not null then
      v_details := v_details || jsonb_build_object(v_key, v_value);
    end if;
  end loop;
  if v_details ? 'content_url' and not internal.is_http_url(v_details ->> 'content_url') then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if v_details ? 'budget_range'
     and (v_details ->> 'budget_range') not in ('under_5k', '5k_20k', '20k_50k', 'over_50k', 'unsure') then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  v_platforms := p_details -> 'platforms';
  if v_platforms is not null and jsonb_typeof(v_platforms) <> 'null' then
    if jsonb_typeof(v_platforms) <> 'array' or jsonb_array_length(v_platforms) > 8
       or exists (select 1 from jsonb_array_elements_text(v_platforms) p
                   where p not in (select e.enumlabel from pg_catalog.pg_enum e
                                    where e.enumtypid = 'public.platform_t'::regtype)) then
      perform internal.fail('VALIDATION_FAILED');
    end if;
    v_details := v_details || jsonb_build_object('platforms', v_platforms);
  end if;
  -- A campaign request says what it is for; a message has a body.
  if (p_kind = 'campaign' and not v_details ? 'goal') or (p_kind = 'contact' and not v_details ? 'message') then
    perform internal.fail('VALIDATION_FAILED');
  end if;

  select i.id into v_id from public.inquiries i
   where i.kind = p_kind::public.inquiry_kind and i.email = v_email::extensions.citext
     and i.details = v_details and i.created_at > now() - interval '10 minutes'
   limit 1;
  if v_id is not null then
    return v_id;
  end if;

  insert into public.inquiries (kind, full_name, email, phone, org_name, details, locale)
  values (p_kind::public.inquiry_kind, internal.clean_name(p_full_name, 120), v_email::extensions.citext, v_phone,
          case when nullif(btrim(coalesce(p_org_name, '')), '') is null then null
               else internal.clean_name(p_org_name, 160) end,
          v_details, p_locale)
  returning id into v_id;
  perform internal.audit_write('inquiry.received', 'inquiries', v_id, null, jsonb_build_object('kind', p_kind));
  return v_id;
end $$;

-- The team marks a request as being handled or closed, with an optional note.
create function public.cmd_update_inquiry(p_id uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_before public.inquiries;
  v_note text := internal.clean_text(p_note, 2000);
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if not authz.has_agency_role('agency_owner', 'campaign_manager', 'community') then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_status not in ('new', 'in_progress', 'closed') then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  select * into v_before from public.inquiries i where i.id = p_id for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  update public.inquiries
     set status = p_status::public.inquiry_status,
         note = coalesce(v_note, note),
         handled_by = case when p_status = 'new' then null else v_uid end,
         handled_at = case when p_status = 'new' then null else now() end
   where id = p_id;
  perform internal.audit_write('inquiry.updated', 'inquiries', p_id,
    jsonb_build_object('status', v_before.status), jsonb_build_object('status', p_status));
end $$;

-- ── The clipper's application ──────────────────────────────────────────────
-- One application is open at a time. While it is pending the clipper may correct it; once
-- decided it is history, and a rejected clipper may apply again.
create function public.cmd_submit_clipper_application(
  p_display_name text,
  p_country      text,
  p_city         text,
  p_bio          text,
  p_accounts     jsonb,     -- [{ "platform": "tiktok", "handle": "name" }, ...] — where the clipper publishes
  p_sample_links text[],
  p_age_confirmed   boolean,
  p_terms_accepted  boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_status public.clipper_status;
  v_min_age int := internal.setting_int('clipper_min_age', 18);
  v_accounts jsonb := '[]'::jsonb;
  v_item jsonb;
  v_handle text;
  v_links text[] := '{}';
  v_link text;
  v_answers jsonb;
  v_id uuid;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select c.status into v_status from public.clipper_profiles c where c.user_id = v_uid for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status <> 'applied' then
    perform internal.fail('FORBIDDEN');   -- already approved, suspended or closed
  end if;
  if p_age_confirmed is not true or p_terms_accepted is not true
     or jsonb_typeof(coalesce(p_accounts, 'null'::jsonb)) <> 'array'
     or jsonb_array_length(p_accounts) not between 1 and 6 then
    perform internal.fail('VALIDATION_FAILED');
  end if;

  for v_item in select * from jsonb_array_elements(p_accounts) loop
    v_handle := regexp_replace(btrim(coalesce(v_item ->> 'handle', '')), '^@', '');
    if (v_item ->> 'platform') is null
       or (v_item ->> 'platform') not in (select e.enumlabel from pg_catalog.pg_enum e
                                           where e.enumtypid = 'public.platform_t'::regtype)
       or v_handle !~ '^[A-Za-z0-9._-]{2,60}$' then
      perform internal.fail('VALIDATION_FAILED');
    end if;
    v_accounts := v_accounts || jsonb_build_array(jsonb_build_object('platform', v_item ->> 'platform', 'handle', v_handle));
  end loop;

  foreach v_link in array coalesce(p_sample_links, '{}') loop
    v_link := btrim(v_link);
    continue when v_link = '';
    if not internal.is_http_url(v_link) then
      perform internal.fail('VALIDATION_FAILED');
    end if;
    v_links := v_links || v_link;
  end loop;
  if cardinality(v_links) not between 1 and 3 then
    perform internal.fail('VALIDATION_FAILED');
  end if;

  update public.clipper_profiles
     set display_name = left(internal.clean_name(p_display_name, 80), 80),
         country = internal.clean_text(p_country, 60),
         city = internal.clean_text(p_city, 60),
         bio = internal.clean_text(p_bio, 600)
   where user_id = v_uid;

  v_answers := jsonb_build_object(
    'accounts', v_accounts,
    'age_confirmed_at', now(),
    'min_age_declared', v_min_age,
    'terms_accepted_at', now());

  select a.id into v_id from public.clipper_applications a
   where a.user_id = v_uid and a.status = 'pending' for update;
  if v_id is not null then
    update public.clipper_applications set answers = v_answers, sample_links = v_links where id = v_id;
    perform internal.audit_write('clipper.application_updated', 'clipper_applications', v_id, null, null);
  else
    insert into public.clipper_applications (user_id, answers, sample_links)
    values (v_uid, v_answers, v_links) returning id into v_id;
    perform internal.audit_write('clipper.application_submitted', 'clipper_applications', v_id, null, null);
  end if;
  return v_id;
end $$;

-- What the application form needs to show before it is filled in.
create function public.clipper_application_options() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'min_age', internal.setting_int('clipper_min_age', 18),
    'platforms', (select jsonb_agg(e.enumlabel order by e.enumsortorder) from pg_catalog.pg_enum e
                   where e.enumtypid = 'public.platform_t'::regtype))
$$;

-- ── Who may call what ──────────────────────────────────────────────────────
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
  public.team_members(uuid),
  public.cmd_update_inquiry(uuid, text, text),
  public.cmd_submit_clipper_application(text, text, text, text, jsonb, text[], boolean, boolean),
  public.clipper_application_options()
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text)
to service_role;
