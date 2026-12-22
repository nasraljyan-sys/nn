-- Clip Mode · 0006 · Rewards bookkeeping, funding, payouts, invoices.
-- All amounts are halalas. Nothing here moves real money (D7): the default payment
-- provider is `simulated`, and every record it produces is flagged is_simulated.

-- What has been reserved / accrued / released / reversed for each clip (BR-5).
create table public.reward_accruals (
  clip_id          uuid primary key references public.clips (id) on delete restrict,
  reserved         bigint not null default 0 check (reserved >= 0),
  accrued          bigint not null default 0 check (accrued >= 0),
  released         bigint not null default 0 check (released >= 0),
  reversed         bigint not null default 0 check (reversed >= 0),
  uncovered        bigint not null default 0 check (uncovered >= 0),  -- earned but not accrued: budget exhausted (BR-5.2)
  last_snapshot_id uuid references public.view_snapshots (id),
  updated_at       timestamptz not null default now(),
  check (released + reversed <= accrued)
);

create table public.funding_records (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid not null references public.campaigns (id) on delete restrict,
  amount       bigint not null check (amount > 0),
  method       public.funding_method not null default 'simulated',
  provider_ref text,
  status       public.funding_status not null default 'pending',
  recorded_by  uuid references public.profiles (id),
  confirmed_by uuid references public.profiles (id),
  confirmed_at timestamptz,
  is_simulated boolean not null default true,
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now(),
  check (method <> 'simulated' or is_simulated)
);
create index funding_records_campaign on public.funding_records (campaign_id);

create table public.payout_methods (
  id             uuid primary key default gen_random_uuid(),
  clipper_id     uuid not null references public.clipper_profiles (user_id) on delete restrict,
  kind           public.payout_kind not null default 'simulated',
  holder_name    text not null,
  iban_encrypted bytea,          -- encrypted with a key kept outside the database
  iban_last4     text check (iban_last4 is null or iban_last4 ~ '^[0-9A-Z]{4}$'),
  verified       boolean not null default false,
  archived_at    timestamptz,
  created_at     timestamptz not null default now(),
  check (kind <> 'iban' or (iban_encrypted is not null and iban_last4 is not null))
);
create index payout_methods_clipper on public.payout_methods (clipper_id);

create table public.withdrawals (
  id               uuid primary key default gen_random_uuid(),
  clipper_id       uuid not null references public.clipper_profiles (user_id) on delete restrict,
  amount           bigint not null check (amount > 0),
  payout_method_id uuid not null references public.payout_methods (id) on delete restrict,
  status           public.withdrawal_status not null default 'requested',
  prepared_by      uuid references public.profiles (id),
  approved_by      uuid references public.profiles (id),
  approved_at      timestamptz,
  paid_by          uuid references public.profiles (id),
  paid_at          timestamptz,
  provider_ref     text,
  rejection_note   text,
  is_simulated     boolean not null default true,
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint withdrawals_rejection_note check (status <> 'rejected' or rejection_note is not null),
  constraint withdrawals_paid_fields check (status <> 'paid' or (paid_by is not null and paid_at is not null))
);
create index withdrawals_status_created on public.withdrawals (status, created_at);
create index withdrawals_clipper on public.withdrawals (clipper_id);
-- BR-6.18: one open withdrawal request per clipper.
create unique index withdrawals_one_open_per_clipper on public.withdrawals (clipper_id)
  where status in ('requested', 'approved');
create trigger withdrawals_updated_at before update on public.withdrawals
  for each row execute function internal.set_updated_at();

alter table public.ledger_transactions
  add constraint ledger_transactions_withdrawal_fk
  foreign key (withdrawal_id) references public.withdrawals (id) on delete restrict;
create index ledger_transactions_withdrawal on public.ledger_transactions (withdrawal_id);

create sequence public.invoice_number_seq;

create table public.invoices (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations (id) on delete restrict,
  campaign_id  uuid references public.campaigns (id) on delete restrict,
  number       text not null unique,
  kind         public.invoice_kind not null,
  subtotal     bigint not null check (subtotal >= 0),
  vat          bigint not null default 0 check (vat >= 0),
  vat_base     text check (vat_base is null or vat_base in ('fee_only', 'full')),
  total        bigint not null check (total >= 0),
  status       public.invoice_status not null default 'draft',
  issued_at    timestamptz,
  pdf_file_id  uuid references public.files (id),
  -- Until e-invoicing requirements are settled, invoices are not tax invoices (BR-6.24).
  is_tax_invoice boolean not null default false,
  is_simulated boolean not null default true,
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now(),
  check (total = subtotal + vat)
);
create index invoices_org on public.invoices (org_id, created_at desc);
create index invoices_campaign on public.invoices (campaign_id);

create table public.invoice_lines (
  id             uuid primary key default gen_random_uuid(),
  invoice_id     uuid not null references public.invoices (id) on delete restrict,
  description_ar text not null,
  description_en text,
  amount         bigint not null check (amount >= 0)
);
create index invoice_lines_invoice on public.invoice_lines (invoice_id);

-- Read models, refreshed inside the command functions; the ledger stays the source of truth.
create table public.campaign_stats (
  campaign_id     uuid primary key references public.campaigns (id) on delete restrict,
  approved_views  bigint not null default 0 check (approved_views >= 0),
  clips_submitted int not null default 0 check (clips_submitted >= 0),
  clips_approved  int not null default 0 check (clips_approved >= 0),
  clippers_count  int not null default 0 check (clippers_count >= 0),
  spent           bigint not null default 0 check (spent >= 0),
  reserved        bigint not null default 0 check (reserved >= 0),
  remaining       bigint not null default 0 check (remaining >= 0),
  updated_at      timestamptz not null default now()
);

create table public.clipper_stats (
  clipper_id     uuid primary key references public.clipper_profiles (user_id) on delete restrict,
  available      bigint not null default 0 check (available >= 0),
  pending        bigint not null default 0 check (pending >= 0),
  withdrawing    bigint not null default 0 check (withdrawing >= 0),
  paid_total     bigint not null default 0 check (paid_total >= 0),
  approved_views bigint not null default 0 check (approved_views >= 0),
  clips_approved int not null default 0 check (clips_approved >= 0),
  updated_at     timestamptz not null default now()
);
