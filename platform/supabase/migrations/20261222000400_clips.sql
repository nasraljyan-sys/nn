-- Clip Mode · 0004 · Clips, reviews, view snapshots, fraud flags, appeals.

create table public.clips (
  id                uuid primary key default gen_random_uuid(),
  campaign_id       uuid not null references public.campaigns (id) on delete restrict,
  clipper_id        uuid not null references public.clipper_profiles (user_id) on delete restrict,
  social_account_id uuid not null references public.social_accounts (id) on delete restrict,
  platform          public.platform_t not null,
  url               text not null,
  platform_video_id text not null check (length(platform_video_id) >= 1),
  terms_version     int not null,
  status            public.clip_status not null default 'submitted',
  submitted_at      timestamptz not null default now(),
  published_at      timestamptz,
  decided_at        timestamptz,
  fix_deadline      timestamptz,
  approved_views    bigint not null default 0 check (approved_views >= 0),
  last_snapshot_at  timestamptz,
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- BR-3.2: the same published video can be submitted only once, system-wide.
  unique (platform, platform_video_id),
  foreign key (campaign_id, terms_version)
    references public.campaign_terms_versions (campaign_id, version)
);
create index clips_campaign_status on public.clips (campaign_id, status);
create index clips_clipper_submitted on public.clips (clipper_id, submitted_at desc);
create trigger clips_updated_at before update on public.clips
  for each row execute function internal.set_updated_at();

create table public.rejection_reasons (
  code       text primary key,
  kind       public.reason_kind not null,
  label_ar   text not null,
  label_en   text not null,
  active     boolean not null default true,
  sort       int not null default 0
);

-- Every review decision, by whom and why. Append-only.
create table public.clip_reviews (
  id            uuid primary key default gen_random_uuid(),
  clip_id       uuid not null references public.clips (id) on delete restrict,
  reviewer_id   uuid not null references public.profiles (id),
  reviewer_side public.review_side not null,
  decision      public.review_decision not null,
  reason_code   text references public.rejection_reasons (code),
  note          text,
  at            timestamptz not null default now(),
  -- BR-3.5: a rejection or change request must carry a reason code and a written explanation.
  constraint clip_reviews_reason_required check (
    decision not in ('request_changes', 'reject')
    or (reason_code is not null and note is not null and length(btrim(note)) >= 3)
  ),
  constraint clip_reviews_note_required check (
    decision not in ('suspend', 'reinstate') or (note is not null and length(btrim(note)) >= 3)
  )
);
create index clip_reviews_clip on public.clip_reviews (clip_id, at);
create trigger clip_reviews_immutable before update or delete on public.clip_reviews
  for each row execute function internal.forbid_mutation();
create trigger clip_reviews_no_truncate before truncate on public.clip_reviews
  for each statement execute function internal.forbid_mutation();

-- Historical record of view readings (BR-4.1). A reading is never edited or deleted;
-- only its review status may move once, from 'recorded' to 'approved' or 'rejected'.
create table public.view_snapshots (
  id               uuid primary key default gen_random_uuid(),
  clip_id          uuid not null references public.clips (id) on delete restrict,
  views            bigint not null check (views >= 0),
  source           public.snapshot_source not null,
  captured_at      timestamptz not null,
  recorded_by      uuid references public.profiles (id),
  evidence_file_id uuid references public.files (id),
  status           public.snapshot_status not null default 'recorded',
  approved_by      uuid references public.profiles (id),
  approved_at      timestamptz,
  note             text,
  created_at       timestamptz not null default now(),
  -- BR-4.2: a manual reading must carry evidence and the person who recorded it.
  constraint view_snapshots_manual_evidence check (
    source = 'api' or (evidence_file_id is not null and recorded_by is not null)
  )
);
create index view_snapshots_clip_captured on public.view_snapshots (clip_id, captured_at desc);

create function internal.view_snapshots_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'IMMUTABLE_RECORD' using detail = 'view snapshots cannot be deleted';
  end if;
  if (new.id, new.clip_id, new.views, new.source, new.captured_at, new.created_at)
       is distinct from (old.id, old.clip_id, old.views, old.source, old.captured_at, old.created_at)
     or new.recorded_by is distinct from old.recorded_by
     or new.evidence_file_id is distinct from old.evidence_file_id then
    raise exception 'IMMUTABLE_RECORD' using detail = 'a recorded view reading cannot be changed';
  end if;
  if old.status <> 'recorded' then
    raise exception 'IMMUTABLE_RECORD' using detail = 'this reading has already been decided';
  end if;
  return new;
end $$;
create trigger view_snapshots_guard before update or delete on public.view_snapshots
  for each row execute function internal.view_snapshots_guard();
create trigger view_snapshots_no_truncate before truncate on public.view_snapshots
  for each statement execute function internal.forbid_mutation();

create table public.fraud_flags (
  id              uuid primary key default gen_random_uuid(),
  clip_id         uuid references public.clips (id) on delete restrict,
  clipper_id      uuid not null references public.clipper_profiles (user_id) on delete restrict,
  signal          text not null,
  details         jsonb not null default '{}'::jsonb,
  severity        public.flag_severity not null default 'low',
  status          public.flag_status not null default 'open',
  raised_by       uuid references public.profiles (id),   -- null = raised by the system
  resolved_by     uuid references public.profiles (id),
  resolved_at     timestamptz,
  resolution_note text,
  created_at      timestamptz not null default now(),
  constraint fraud_flags_resolution check (
    status = 'open' or (resolved_by is not null and resolved_at is not null and resolution_note is not null)
  )
);
create index fraud_flags_open on public.fraud_flags (status, created_at);
create index fraud_flags_clip on public.fraud_flags (clip_id);
create index fraud_flags_clipper on public.fraud_flags (clipper_id);

create table public.appeals (
  id               uuid primary key default gen_random_uuid(),
  clip_id          uuid not null references public.clips (id) on delete restrict,
  clipper_id       uuid not null references public.clipper_profiles (user_id) on delete restrict,
  body             text not null check (length(btrim(body)) >= 3),
  evidence_file_id uuid references public.files (id),
  status           public.appeal_status not null default 'open',
  decided_by       uuid references public.profiles (id),
  decided_at       timestamptz,
  decision_note    text,
  created_at       timestamptz not null default now(),
  constraint appeals_decision check (
    status in ('open', 'withdrawn') or (decided_by is not null and decided_at is not null and decision_note is not null)
  )
);
create index appeals_status on public.appeals (status, created_at);
create index appeals_clip on public.appeals (clip_id);
-- One open appeal per clip at a time.
create unique index appeals_one_open_per_clip on public.appeals (clip_id) where status = 'open';
