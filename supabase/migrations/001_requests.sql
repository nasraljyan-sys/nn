-- Clip Mode: storage for the two website forms.
-- Visitors (anon key) may only INSERT. There is no SELECT/UPDATE/DELETE policy,
-- so rows are readable only by admins (Supabase dashboard or the service role).

create table if not exists public.campaign_requests (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 2 and 120),
  account       text not null check (char_length(account) between 2 and 160),
  contact       text not null check (char_length(contact) between 5 and 160),
  content_url   text not null check (content_url ~* '^https?://' and char_length(content_url) <= 500),
  goal          text not null check (char_length(goal) between 10 and 2000),
  budget_sar    integer check (budget_sar is null or budget_sar between 1 and 100000000),
  budget_undecided boolean not null default false
);

create table if not exists public.publisher_applications (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 2 and 120),
  country       text not null check (char_length(country) between 2 and 80),
  email         text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  platform      text not null check (char_length(platform) between 2 and 60),
  account_url   text not null check (account_url ~* '^https?://' and char_length(account_url) <= 500),
  portfolio_url text check (portfolio_url is null or (portfolio_url ~* '^https?://' and char_length(portfolio_url) <= 500))
);

alter table public.campaign_requests enable row level security;
alter table public.publisher_applications enable row level security;

create policy "visitors can submit campaign requests"
  on public.campaign_requests for insert to anon with check (true);

create policy "visitors can submit publisher applications"
  on public.publisher_applications for insert to anon with check (true);

grant insert on public.campaign_requests to anon;
grant insert on public.publisher_applications to anon;
