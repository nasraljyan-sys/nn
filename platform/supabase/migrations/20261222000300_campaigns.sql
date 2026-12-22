-- Clip Mode · 0003 · Files and campaigns.

create table public.files (
  id            uuid primary key default gen_random_uuid(),
  bucket        text not null,
  path          text not null,
  owner_user_id uuid references public.profiles (id),
  org_id        uuid references public.organizations (id),
  campaign_id   uuid,                         -- FK added below, after campaigns exists
  mime          text not null,
  size_bytes    bigint not null check (size_bytes >= 0),
  sha256        text,
  purpose       text not null,
  scan_status   public.scan_status not null default 'pending',
  delete_after  timestamptz,
  created_at    timestamptz not null default now(),
  unique (bucket, path)
);
create index files_org_id on public.files (org_id);
create index files_delete_after on public.files (delete_after) where delete_after is not null;

alter table public.profiles
  add constraint profiles_avatar_file_fk foreign key (avatar_file_id) references public.files (id);

create sequence public.campaign_code_seq;

create table public.campaigns (
  id                     uuid primary key default gen_random_uuid(),
  org_id                 uuid not null references public.organizations (id) on delete restrict,
  code                   text not null unique
                           default 'CM-' || lpad(nextval('public.campaign_code_seq')::text, 4, '0'),
  title_ar               text not null check (length(btrim(title_ar)) between 1 and 160),
  title_en               text,
  objective              text,
  audience_note          text,
  category               text,
  status                 public.campaign_status not null default 'draft',
  status_reason          text,
  platforms              public.platform_t[] not null check (cardinality(platforms) >= 1),

  -- Commercial terms. Nothing here has a default value: every figure is entered per campaign (D6).
  pricing_model          public.pricing_t,
  rate_per_1000          bigint check (rate_per_1000 is null or rate_per_1000 > 0),   -- halalas
  fixed_reward           bigint check (fixed_reward is null or fixed_reward > 0),     -- halalas
  min_views              bigint not null default 0 check (min_views >= 0),
  clip_cap               bigint check (clip_cap is null or clip_cap > 0),             -- halalas
  clipper_cap            bigint check (clipper_cap is null or clipper_cap > 0),       -- halalas
  requested_budget       bigint check (requested_budget is null or requested_budget > 0),
  rewards_budget         bigint check (rewards_budget is null or rewards_budget > 0), -- halalas
  fee_amount             bigint check (fee_amount is null or fee_amount >= 0),        -- halalas
  fee_model              jsonb,
  review_reserve_pct     numeric(5,2) check (review_reserve_pct is null or review_reserve_pct between 0 and 100),
  close_submissions_pct  numeric(5,2) check (close_submissions_pct is null or close_submissions_pct between 0 and 100),
  earning_window_days    int check (earning_window_days is null or earning_window_days > 0),
  hold_days              int check (hold_days is null or hold_days >= 0),
  client_can_review      boolean not null default false,
  audience_rule          jsonb,

  starts_at              timestamptz,
  ends_at                timestamptz,
  submissions_closed_at  timestamptz,
  completed_at           timestamptz,
  completion_reason      text check (completion_reason is null or completion_reason in ('ended', 'budget_exhausted', 'manual')),
  settled_at             timestamptz,

  managed_by             uuid references public.profiles (id),
  created_by             uuid references public.profiles (id),
  current_terms_version  int,
  is_demo                boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  check (ends_at is null or starts_at is null or ends_at > starts_at),
  -- Once a campaign leaves draft/in_review its commercial terms must be complete (BR-2.3).
  constraint campaigns_terms_complete check (
    status in ('draft', 'in_review', 'cancelled')
    or (
      pricing_model is not null
      and rewards_budget is not null
      and fee_amount is not null
      and starts_at is not null and ends_at is not null
      and current_terms_version is not null
      and case pricing_model
            when 'cpm'    then rate_per_1000 is not null
            when 'fixed'  then fixed_reward is not null
            when 'hybrid' then rate_per_1000 is not null and fixed_reward is not null
          end
    )
  )
);
create index campaigns_org_status on public.campaigns (org_id, status);
create index campaigns_status_ends_at on public.campaigns (status, ends_at);
create trigger campaigns_updated_at before update on public.campaigns
  for each row execute function internal.set_updated_at();

alter table public.files
  add constraint files_campaign_fk foreign key (campaign_id) references public.campaigns (id);
create index files_campaign_id on public.files (campaign_id);

-- Campaign instructions are versioned and never edited: a change is a new version (BR-2.12).
create table public.campaign_terms_versions (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid not null references public.campaigns (id) on delete restrict,
  version      int not null check (version >= 1),
  body_ar      text not null,
  body_en      text,
  requirements jsonb not null default '{}'::jsonb,
  -- Snapshot of the commercial terms that applied to clips submitted under this version.
  terms        jsonb not null default '{}'::jsonb,
  change_note  text,
  published_by uuid references public.profiles (id),
  published_at timestamptz not null default now(),
  unique (campaign_id, version)
);
create trigger campaign_terms_versions_immutable before update or delete on public.campaign_terms_versions
  for each row execute function internal.forbid_mutation();
create trigger campaign_terms_versions_no_truncate before truncate on public.campaign_terms_versions
  for each statement execute function internal.forbid_mutation();

create table public.campaign_assets (
  id                  uuid primary key default gen_random_uuid(),
  campaign_id         uuid not null references public.campaigns (id) on delete restrict,
  file_id             uuid not null references public.files (id) on delete restrict,
  kind                public.asset_kind not null,
  title               text,
  visible_to_clippers boolean not null default false,
  created_at          timestamptz not null default now()
);
create index campaign_assets_campaign_id on public.campaign_assets (campaign_id);

create table public.campaign_participants (
  id                     uuid primary key default gen_random_uuid(),
  campaign_id            uuid not null references public.campaigns (id) on delete restrict,
  clipper_id             uuid not null references public.clipper_profiles (user_id) on delete restrict,
  status                 public.participant_status not null default 'joined',
  accepted_terms_version int not null,
  joined_at              timestamptz not null default now(),
  unique (campaign_id, clipper_id)
);
create index campaign_participants_clipper_id on public.campaign_participants (clipper_id);

-- Full history of campaign state changes (BR-2.14). Append-only.
create table public.campaign_state_events (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete restrict,
  from_status public.campaign_status,
  to_status   public.campaign_status not null,
  actor_id    uuid references public.profiles (id),
  reason      text,
  at          timestamptz not null default now()
);
create index campaign_state_events_campaign on public.campaign_state_events (campaign_id, at);
create trigger campaign_state_events_immutable before update or delete on public.campaign_state_events
  for each row execute function internal.forbid_mutation();
create trigger campaign_state_events_no_truncate before truncate on public.campaign_state_events
  for each statement execute function internal.forbid_mutation();
