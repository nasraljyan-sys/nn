-- Clip Mode · 0002 · Identity: profiles, organisations, memberships, clippers.

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete restrict,
  full_name      text not null check (length(btrim(full_name)) between 1 and 120),
  phone          text check (phone is null or length(phone) between 6 and 20),
  locale         text not null default 'ar' check (locale in ('ar', 'en')),
  avatar_file_id uuid,
  status         public.user_status not null default 'active',
  is_demo        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function internal.set_updated_at();

create table public.organizations (
  id             uuid primary key default gen_random_uuid(),
  type           public.org_type not null,
  name_ar        text not null check (length(btrim(name_ar)) between 1 and 160),
  name_en        text check (name_en is null or length(btrim(name_en)) between 1 and 160),
  commercial_reg text,
  vat_number     text,
  billing_email  extensions.citext,
  status         public.org_status not null default 'active',
  is_demo        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
-- Decision D1: Clip Mode is one agency, not a marketplace. Exactly one agency row may exist.
create unique index organizations_single_agency on public.organizations ((type)) where type = 'agency';
create trigger organizations_updated_at before update on public.organizations
  for each row execute function internal.set_updated_at();

-- One row per (person, organisation). A person may hold several agency roles (BR-1.1).
create table public.memberships (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete restrict,
  org_id      uuid not null references public.organizations (id) on delete restrict,
  roles       public.member_role[] not null check (cardinality(roles) >= 1),
  permissions jsonb not null default '{}'::jsonb check (jsonb_typeof(permissions) = 'object'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, org_id)
);
create index memberships_org_id on public.memberships (org_id);
create trigger memberships_updated_at before update on public.memberships
  for each row execute function internal.set_updated_at();

-- Agency roles only inside the agency; brand roles only inside a brand.
create function internal.memberships_roles_match_org() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_type public.org_type;
  v_brand_roles public.member_role[] := array['brand_owner', 'brand_member']::public.member_role[];
begin
  select type into v_type from public.organizations where id = new.org_id;
  if v_type = 'brand' and not (new.roles <@ v_brand_roles) then
    raise exception 'ROLE_ORG_MISMATCH' using detail = 'agency roles cannot be granted inside a brand organisation';
  end if;
  if v_type = 'agency' and (new.roles && v_brand_roles) then
    raise exception 'ROLE_ORG_MISMATCH' using detail = 'brand roles cannot be granted inside the agency';
  end if;
  return new;
end $$;
create trigger memberships_roles_match_org before insert or update on public.memberships
  for each row execute function internal.memberships_roles_match_org();

create table public.invitations (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations (id) on delete restrict,
  email       extensions.citext not null,
  roles       public.member_role[] not null check (cardinality(roles) >= 1),
  permissions jsonb not null default '{}'::jsonb,
  token_hash  text not null unique,           -- only a hash of the one-time token is stored
  expires_at  timestamptz not null,
  accepted_at timestamptz,
  invited_by  uuid not null references public.profiles (id),
  created_at  timestamptz not null default now()
);
create index invitations_org_id on public.invitations (org_id);

create table public.clipper_profiles (
  user_id           uuid primary key references public.profiles (id) on delete restrict,
  display_name      text not null check (length(btrim(display_name)) between 1 and 80),
  country           text,
  city              text,
  bio               text check (bio is null or length(bio) <= 600),
  status            public.clipper_status not null default 'applied',
  tier              text,
  approved_by       uuid references public.profiles (id),
  approved_at       timestamptz,
  suspension_reason text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index clipper_profiles_status on public.clipper_profiles (status);
create trigger clipper_profiles_updated_at before update on public.clipper_profiles
  for each row execute function internal.set_updated_at();

create table public.clipper_applications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.clipper_profiles (user_id) on delete restrict,
  answers       jsonb not null default '{}'::jsonb,
  sample_links  text[] not null default '{}',
  status        public.application_status not null default 'pending',
  decided_by    uuid references public.profiles (id),
  decided_at    timestamptz,
  decision_note text,
  created_at    timestamptz not null default now()
);
create index clipper_applications_status on public.clipper_applications (status, created_at);

create table public.social_accounts (
  id                uuid primary key default gen_random_uuid(),
  clipper_id        uuid not null references public.clipper_profiles (user_id) on delete restrict,
  platform          public.platform_t not null,
  handle            text not null check (length(btrim(handle)) between 1 and 80),
  platform_user_id  text,
  verification      public.verification_t not null default 'unverified',
  verification_code text,
  verified_by       uuid references public.profiles (id),
  verified_at       timestamptz,
  oauth_token_ref   text,   -- reference to an encrypted secret kept elsewhere; never the token itself
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
-- One social account belongs to one clipper across the whole system (anti-fraud).
create unique index social_accounts_platform_handle on public.social_accounts (platform, lower(handle));
create index social_accounts_clipper_id on public.social_accounts (clipper_id);
create trigger social_accounts_updated_at before update on public.social_accounts
  for each row execute function internal.set_updated_at();
