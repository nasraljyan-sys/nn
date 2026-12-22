-- Clip Mode · 0007 · Notifications, support, learning, audit log, jobs, referrals.

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete restrict,
  kind       text not null,
  title_ar   text not null,
  title_en   text,
  body_ar    text,
  body_en    text,
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_unread on public.notifications (user_id, read_at, created_at desc);

create table public.notification_templates (
  key        text not null,
  channel    public.notification_channel not null default 'in_app',
  subject_ar text not null,
  subject_en text,
  body_ar    text not null,
  body_en    text,
  active     boolean not null default true,
  primary key (key, channel)
);

create table public.support_tickets (
  id                uuid primary key default gen_random_uuid(),
  opened_by         uuid not null references public.profiles (id) on delete restrict,
  org_id            uuid references public.organizations (id),
  campaign_id       uuid references public.campaigns (id),
  clip_id           uuid references public.clips (id),
  category          text not null,
  subject           text not null,
  status            public.ticket_status not null default 'open',
  assigned_to       uuid references public.profiles (id),
  first_response_at timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index support_tickets_status on public.support_tickets (status, created_at);
create index support_tickets_opened_by on public.support_tickets (opened_by);
create trigger support_tickets_updated_at before update on public.support_tickets
  for each row execute function internal.set_updated_at();

create table public.ticket_messages (
  id        uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete restrict,
  author_id uuid not null references public.profiles (id),
  body      text not null check (length(btrim(body)) >= 1),
  file_id   uuid references public.files (id),
  internal  boolean not null default false,   -- internal notes are never shown to the requester
  at        timestamptz not null default now()
);
create index ticket_messages_ticket on public.ticket_messages (ticket_id, at);

create table public.learning_articles (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  title_ar   text not null,
  title_en   text,
  body_ar    text not null,
  body_en    text,
  audience   public.article_audience not null,
  published  boolean not null default false,
  sort       int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger learning_articles_updated_at before update on public.learning_articles
  for each row execute function internal.set_updated_at();

-- Who did what, when, to which record (SECURITY-PLAN §3.7). Append-only.
create table public.audit_log (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  actor_id   uuid,            -- no FK on purpose: the trail must survive anything else
  actor_role text,
  action     text not null,
  entity     text not null,
  entity_id  uuid,
  before     jsonb,
  after      jsonb,
  ip         inet,
  user_agent text,
  request_id text
);
create index audit_log_entity on public.audit_log (entity, entity_id, at desc);
create index audit_log_actor on public.audit_log (actor_id, at desc);
create trigger audit_log_immutable before update or delete on public.audit_log
  for each row execute function internal.forbid_mutation();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function internal.forbid_mutation();

-- Writes one audit row. The actor comes from the session (auth.uid()); request context
-- (ip, user agent, request id) is passed by the server through transaction-local settings.
create function internal.audit_write(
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
  v_id bigint;
begin
  insert into public.audit_log (actor_id, actor_role, action, entity, entity_id, before, after, ip, user_agent, request_id)
  values (
    coalesce(p_actor, auth.uid()),
    p_actor_role,
    p_action, p_entity, p_entity_id, p_before, p_after,
    nullif(current_setting('clipmode.request_ip', true), '')::inet,
    nullif(current_setting('clipmode.user_agent', true), ''),
    nullif(current_setting('clipmode.request_id', true), '')
  )
  returning id into v_id;
  return v_id;
end $$;

-- Background jobs queue. Re-running a job with the same idempotency key has no second effect.
create table public.jobs (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null,
  payload         jsonb not null default '{}'::jsonb,
  run_at          timestamptz not null default now(),
  status          public.job_status not null default 'queued',
  attempts        int not null default 0 check (attempts >= 0),
  last_error      text,
  idempotency_key text unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index jobs_due on public.jobs (status, run_at);
create trigger jobs_updated_at before update on public.jobs
  for each row execute function internal.set_updated_at();

-- Exists for when the referral programme is approved; unused while settings.referrals_enabled is false.
create table public.referrals (
  id                  uuid primary key default gen_random_uuid(),
  referrer_clipper_id uuid not null references public.clipper_profiles (user_id) on delete restrict,
  referred_clipper_id uuid not null unique references public.clipper_profiles (user_id) on delete restrict,
  status              text not null default 'pending',
  created_at          timestamptz not null default now(),
  check (referrer_clipper_id <> referred_clipper_id)
);
create index referrals_referrer on public.referrals (referrer_clipper_id);
