-- Clip Mode · 0028 · Notifications and their texts, e-mail that waits for a provider, support
-- and the learning centre (BR §9, API-SPECIFICATION §3.8).

-- ── 1. The events people are told of ───────────────────────────────────────
-- One line for each kind of notification: whose it is, and whether its title names a campaign
-- or a document. A test holds this list against every command that notifies.
create function internal.notification_events() returns table (kind text, panel text, has_code boolean)
language sql immutable set search_path = '' as $$
  values
    ('clip.approved', 'clipper', false), ('clip.changes_requested', 'clipper', false), ('clip.rejected', 'clipper', false),
    ('clip.expired', 'clipper', false), ('clip.suspended', 'clipper', false), ('clip.reinstated', 'clipper', false), ('clip.reversed', 'clipper', false),
    ('reward.released', 'clipper', false), ('balance.adjusted', 'clipper', false),
    ('withdrawal.approved', 'clipper', false), ('withdrawal.paid', 'clipper', false), ('withdrawal.rejected', 'clipper', false),
    ('payout_method.verified', 'clipper', false), ('payout_method.refused', 'clipper', false), ('payout_method.changed', 'clipper', false),
    ('appeal.overturned', 'clipper', false), ('appeal.upheld', 'clipper', false), ('appeal.paid', 'clipper', false),
    ('campaign.terms_updated', 'clipper', true), ('campaign.removed', 'clipper', true),
    ('campaign.paused_for_clippers', 'clipper', true), ('campaign.resumed_for_clippers', 'clipper', true), ('campaign.ended_for_clippers', 'clipper', true),
    ('social_account.verified', 'clipper', false), ('social_account.refused', 'clipper', false), ('social_account.claim_lapsed', 'clipper', false),
    ('clipper.application_approved', 'clipper', false), ('clipper.application_rejected', 'clipper', false),
    ('clipper.suspended', 'clipper', false), ('clipper.reinstated', 'clipper', false), ('clipper.banned', 'clipper', false),
    ('campaign.returned', 'brand', true), ('campaign.approved', 'brand', true), ('campaign.active', 'brand', true), ('campaign.paused', 'brand', true),
    ('campaign.completed', 'brand', true), ('campaign.settled', 'brand', true), ('campaign.pause_request_dismissed', 'brand', true),
    ('campaign.budget_70', 'brand', true), ('campaign.budget_90', 'brand', true), ('clip.awaiting_opinion', 'brand', false),
    ('invoice.issued', 'brand', true), ('refund.completed', 'brand', false), ('refund.carried', 'brand', false),
    ('campaign.cancelled', 'brand', true),
    ('inquiry.received', 'admin', false), ('clipper.applied', 'admin', false),
    ('campaign.submitted', 'admin', true), ('campaign.awaiting_funding', 'admin', true), ('campaign.funded', 'admin', true),
    ('campaign.pause_requested', 'admin', true), ('campaign.assigned', 'admin', true),
    ('fraud.flag_opened', 'admin', false), ('appeal.opened', 'admin', false), ('appeal.owed', 'admin', false),
    ('withdrawal.requested', 'admin', false), ('payout_method.added', 'admin', false), ('refund.requested', 'admin', false),
    ('reward.reversal_shortfall', 'admin', false), ('ledger.mismatch', 'admin', false),
    ('ticket.opened', 'admin', false), ('ticket.message', 'admin', false), ('ticket.assigned', 'admin', false),
    ('ticket.answered', 'both', false), ('ticket.resolved', 'both', false)
$$;

-- Where a notification is read: the panel its link opens, or its event's own.
create function internal.notification_panel(p_kind text, p_link text) returns text
language sql stable security definer set search_path = '' as $$
  select case when split_part(coalesce(p_link, ''), '/', 2) in ('admin', 'brand', 'clipper') then split_part(p_link, '/', 2)
              else (select e.panel from internal.notification_events() e where e.kind = p_kind) end
$$;

-- ── 2. Texts the owner may write themselves ────────────────────────────────
-- Without one, the text the command wrote stands. `{code}` is the campaign or document the
-- event is about. An e-mail is sent only for an event that has an e-mail text, and only
-- once a provider is chosen (setting `email_provider`, closed on the screen).
insert into public.settings (key, value) values ('email_provider', '"none"') on conflict (key) do nothing;
update public.settings
   set value = value || '{"ticket_open":{"max":10,"window_minutes":1440},"ticket_reply":{"max":60,"window_minutes":60}}'::jsonb
 where key = 'rate_limits';

create table public.email_deliveries (
  notification_id uuid primary key references public.notifications (id) on delete cascade,
  status     text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed')),
  attempts   int not null default 0,
  claimed_at timestamptz,
  sent_at    timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);
create index email_deliveries_queued on public.email_deliveries (created_at) where status = 'queued';
alter table public.email_deliveries enable row level security;
alter table public.email_deliveries force row level security;
revoke all on public.email_deliveries from public, anon, authenticated;

create function internal.code_in(p_title text) returns text
language sql immutable set search_path = '' as $$
  select substring(p_title from ': ([A-Z]{2,4}-[0-9-]+)$')
$$;

create function internal.notifications_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_text public.notification_templates;
  v_code text := coalesce(internal.code_in(new.title_ar), '');
begin
  select * into v_text from public.notification_templates t where t.key = new.kind and t.channel = 'in_app' and t.active;
  if found then
    new.title_ar := replace(v_text.subject_ar, '{code}', v_code);
    new.title_en := replace(coalesce(v_text.subject_en, v_text.subject_ar), '{code}', v_code);
    new.body_ar := nullif(replace(v_text.body_ar, '{code}', v_code), '');
    new.body_en := nullif(replace(coalesce(v_text.body_en, v_text.body_ar), '{code}', v_code), '');
  end if;
  return new;
end $$;
create trigger notifications_texts before insert on public.notifications for each row execute function internal.notifications_before_insert();

create function internal.notifications_after_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(internal.setting_json('email_provider') #>> '{}', 'none') <> 'none'
     and exists (select 1 from public.notification_templates t where t.key = new.kind and t.channel = 'email' and t.active) then
    insert into public.email_deliveries (notification_id) values (new.id);
  end if;
  return null;
end $$;
create trigger notifications_email after insert on public.notifications for each row execute function internal.notifications_after_insert();

create function public.notification_templates_list()
returns table (kind text, panel text, has_code boolean, channel public.notification_channel, subject_ar text, subject_en text, body_ar text, body_en text, active boolean)
language sql stable security definer set search_path = '' as $$
  select e.kind, e.panel, e.has_code, t.channel, t.subject_ar, t.subject_en, t.body_ar, t.body_en, t.active
    from internal.notification_events() with ordinality e (kind, panel, has_code, n)
    left join public.notification_templates t on t.key = e.kind
   where authz.is_owner()
   order by e.n, t.channel
$$;

create function public.cmd_template_save(p_kind text, p_channel public.notification_channel, p_subject_ar text, p_subject_en text, p_body_ar text, p_body_en text, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_event record;
  v_before jsonb;
  v_ar text := regexp_replace(coalesce(internal.clean_text(p_subject_ar, 160), ''), '\s+', ' ', 'g');
  v_en text := nullif(regexp_replace(coalesce(internal.clean_text(p_subject_en, 160), ''), '\s+', ' ', 'g'), '');
  v_body_ar text := coalesce(internal.clean_text(p_body_ar, 1000), '');
  v_body_en text := internal.clean_text(p_body_en, 1000);
  v_field record;
begin
  perform internal.require_agency_role('agency_owner');
  select * into v_event from internal.notification_events() e where e.kind = p_kind;
  if not found or p_channel is null then
    perform internal.fail('NOT_FOUND');
  end if;
  if length(v_ar) < 3 then
    perform internal.fail('VALIDATION_FAILED', 'subject_ar');
  end if;
  if p_channel = 'email' and v_body_ar = '' then
    perform internal.fail('VALIDATION_FAILED', 'body_ar');
  end if;
  -- A name in braces that nothing fills in would reach people as it is.
  for v_field in select * from (values ('subject_ar', v_ar), ('subject_en', v_en), ('body_ar', v_body_ar), ('body_en', v_body_en)) f (name, value) loop
    if replace(coalesce(v_field.value, ''), case when v_event.has_code then '{code}' else '' end, '') ~ '[{}]' then
      perform internal.fail('VALIDATION_FAILED', v_field.name);
    end if;
  end loop;
  select to_jsonb(t) into v_before from public.notification_templates t where t.key = p_kind and t.channel = p_channel for update;
  insert into public.notification_templates (key, channel, subject_ar, subject_en, body_ar, body_en, active)
  values (p_kind, p_channel, v_ar, v_en, v_body_ar, v_body_en, coalesce(p_active, true))
  on conflict (key, channel) do update set subject_ar = excluded.subject_ar, subject_en = excluded.subject_en,
    body_ar = excluded.body_ar, body_en = excluded.body_en, active = excluded.active;
  perform internal.audit_write('template.saved', 'notification_templates', null, v_before,
    jsonb_build_object('key', p_kind, 'channel', p_channel, 'subject_ar', v_ar, 'subject_en', v_en, 'body_ar', v_body_ar, 'body_en', v_body_en, 'active', coalesce(p_active, true)));
end $$;

create function public.cmd_template_reset(p_kind text, p_channel public.notification_channel) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_before jsonb;
begin
  perform internal.require_agency_role('agency_owner');
  delete from public.notification_templates t where t.key = p_kind and t.channel = p_channel returning to_jsonb(t) into v_before;
  if v_before is not null then
    perform internal.audit_write('template.reset', 'notification_templates', null, v_before, null);
  end if;
end $$;

-- ── 3. Reading them ────────────────────────────────────────────────────────
create index notifications_user_newest on public.notifications (user_id, created_at desc, id);

create function public.my_notifications(p_panel text, p_unread boolean default false, p_page int default 1)
returns table (id uuid, kind text, title_ar text, title_en text, body_ar text, body_en text, link text, read_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select n.id, n.kind, n.title_ar, n.title_en, n.body_ar, n.body_en, n.link, n.read_at, n.created_at
    from public.notifications n
   where n.user_id = authz.uid() and internal.notification_panel(n.kind, n.link) = p_panel
     and (p_panel <> 'admin' or authz.is_agency())
     and (not coalesce(p_unread, false) or n.read_at is null)
   order by n.created_at desc, n.id
   limit 26 offset greatest(coalesce(p_page, 1) - 1, 0)::bigint * 25      -- one more than a page: whether another follows
$$;

create function public.my_unread() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(x.panel, x.n), '{}'::jsonb)
    from (select internal.notification_panel(n.kind, n.link) as panel, count(*) as n
            from public.notifications n where n.user_id = authz.uid() and n.read_at is null group by 1) x
   where x.panel is not null and (x.panel <> 'admin' or authz.is_agency())
$$;

-- One notification, or everything unread in a panel. Reading one answers where it leads.
create function public.cmd_notifications_read(p_id uuid default null, p_panel text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_link text;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if p_id is not null then
    update public.notifications n set read_at = coalesce(n.read_at, now()) where n.id = p_id and n.user_id = authz.uid() returning n.link into v_link;
    if not found then
      perform internal.fail('NOT_FOUND');
    end if;
    return v_link;
  end if;
  update public.notifications n set read_at = now()
   where n.user_id = authz.uid() and n.read_at is null and internal.notification_panel(n.kind, n.link) = p_panel;
  return null;
end $$;

-- ── 4. Events nobody was told of until now ─────────────────────────────────
-- The clippers of a campaign, when it stops, runs again or ends.
create function internal.campaign_events_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := (select c.code from public.campaigns c where c.id = new.campaign_id);
  v_kind text;
  v_ar text;
  v_en text;
begin
  if new.to_status = 'paused' then
    v_kind := 'campaign.paused_for_clippers'; v_ar := 'توقفت الحملة مؤقتاً: '; v_en := 'Campaign paused: ';
  elsif new.to_status = 'active' and new.from_status = 'paused' then
    v_kind := 'campaign.resumed_for_clippers'; v_ar := 'عادت الحملة: '; v_en := 'Campaign running again: ';
  elsif new.to_status in ('completed', 'cancelled') and new.from_status in ('active', 'paused') then
    v_kind := 'campaign.ended_for_clippers'; v_ar := 'انتهت الحملة: '; v_en := 'Campaign ended: ';
  else
    return null;
  end if;
  insert into public.notifications (user_id, kind, title_ar, title_en, link)
  select p.clipper_id, v_kind, v_ar || v_code, v_en || v_code, internal.campaign_link('clipper', new.campaign_id)
    from public.campaign_participants p where p.campaign_id = new.campaign_id and p.status = 'joined';
  return null;
end $$;
create trigger campaign_state_events_notify after insert on public.campaign_state_events for each row execute function internal.campaign_events_notify();

-- The agency, when somebody new asks for something (BR §9).
create function internal.arrivals_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'inquiries' then
    perform internal.notify_agency('{campaign_manager,community}', 'inquiry.received',
      case when new.kind = 'campaign' then 'طلب حملة جديد من الموقع' else 'رسالة جديدة من الموقع' end,
      case when new.kind = 'campaign' then 'A new campaign request from the site' else 'A new message from the site' end, '/admin/requests');
  else
    perform internal.notify_agency('{campaign_manager,community}', 'clipper.applied', 'طلب انضمام كليبر جديد', 'A new clipper application', '/admin/clippers');
  end if;
  return null;
end $$;
create trigger inquiries_notify after insert on public.inquiries for each row execute function internal.arrivals_notify();
create trigger clipper_applications_notify after insert on public.clipper_applications for each row execute function internal.arrivals_notify();

-- ── 5. E-mail, for the server's adapter only ───────────────────────────────
create function public.cmd_emails_claim(p_limit int)
returns table (notification_id uuid, email text, locale text, subject text, body text, link text)
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(internal.setting_json('email_provider') #>> '{}', 'none') = 'none' then
    return;
  end if;
  return query
  with due as (
    select d.notification_id from public.email_deliveries d
     where d.status = 'queued' or (d.status = 'sending' and d.claimed_at < now() - interval '15 minutes' and d.attempts < 3)
     order by d.created_at limit least(greatest(coalesce(p_limit, 1), 1), 50) for update skip locked),
  taken as (
    update public.email_deliveries d set status = 'sending', claimed_at = now(), attempts = d.attempts + 1
      from due where d.notification_id = due.notification_id returning d.notification_id)
  select n.id, u.email::text, coalesce(p.locale::text, 'ar'),
         replace(case when p.locale::text = 'en' then coalesce(t.subject_en, t.subject_ar) else t.subject_ar end, '{code}', coalesce(internal.code_in(n.title_ar), '')),
         replace(case when p.locale::text = 'en' then coalesce(t.body_en, t.body_ar) else t.body_ar end, '{code}', coalesce(internal.code_in(n.title_ar), '')),
         n.link
    from taken
    join public.notifications n on n.id = taken.notification_id
    join public.profiles p on p.id = n.user_id and p.status = 'active'
    join auth.users u on u.id = n.user_id and u.email_confirmed_at is not null
    join public.notification_templates t on t.key = n.kind and t.channel = 'email' and t.active;
end $$;

create function public.cmd_email_done(p_notification uuid, p_sent boolean, p_error text default null) returns void
language sql security definer set search_path = '' as $$
  update public.email_deliveries d
     set status = case when p_sent then 'sent' when d.attempts >= 3 then 'failed' else 'queued' end,
         sent_at = case when p_sent then now() end, last_error = case when not p_sent then left(p_error, 300) end
   where d.notification_id = p_notification and d.status = 'sending'
$$;

-- ── 6. Support ─────────────────────────────────────────────────────────────
-- `open` waits for the agency, `pending` for the person who wrote; `resolved` may be reopened
-- by writing again; `closed` is the end. A ticket is between its writer and the agency.
alter table public.support_tickets add column waiting_since timestamptz default now();

-- The person who wrote it, while they still belong to the client it was written for.
create function authz.ticket_writer(p_opened_by uuid, p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_opened_by = authz.uid() and (p_org is null or p_org = any (authz.brand_orgs())), false)
$$;
drop policy support_tickets_read on public.support_tickets;
create policy support_tickets_read on public.support_tickets for select to authenticated using (
  authz.ticket_writer(opened_by, org_id)
  or assigned_to = (select authz.uid()) and (select authz.is_agency())
  or (select authz.has_agency_role('community', 'campaign_manager'))
);
-- A note is about its writer: somebody of the agency who wrote the ticket does not read it either.
drop policy ticket_messages_read on public.ticket_messages;
create policy ticket_messages_read on public.ticket_messages for select to authenticated using (
  exists (select 1 from public.support_tickets t where t.id = ticket_id and (not internal or t.opened_by <> (select authz.uid())))
  and (not internal or (select authz.is_agency()))
);

create function internal.ticket_link(p_ticket public.support_tickets) returns text
language sql immutable set search_path = '' as $$
  select case when p_ticket.org_id is not null then '/brand/messages/' else '/clipper/support/' end || p_ticket.id::text
$$;

-- Whoever answers for a ticket: the person it is given to, or everyone who may take it. One
-- unread notification for a ticket is enough.
create function internal.ticket_tell_agency(p_ticket public.support_tickets, p_kind text, p_title_ar text, p_title_en text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title_ar, title_en, link)
  select m.user_id, p_kind, p_title_ar, p_title_en, '/admin/support/' || p_ticket.id::text
    from public.memberships m
    join public.organizations o on o.id = m.org_id and o.type = 'agency'
    join public.profiles p on p.id = m.user_id and p.status = 'active'
   where case when p_ticket.assigned_to is not null then m.user_id = p_ticket.assigned_to
              else m.roles && (case when p_ticket.org_id is not null then '{community,campaign_manager,agency_owner}' else '{community,agency_owner}' end)::public.member_role[] end
     and m.user_id is distinct from auth.uid()
     and not exists (select 1 from public.notifications n where n.user_id = m.user_id and n.read_at is null and n.link = '/admin/support/' || p_ticket.id::text)
$$;

create function internal.ticket_limit(p_bucket text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_limit jsonb := public.cmd_rate_limit(p_bucket, authz.uid()::text);
begin
  if not (v_limit ->> 'allowed')::boolean then
    perform internal.fail('RATE_LIMITED', v_limit ->> 'retry_after_seconds');
  end if;
end $$;

create function internal.ticket_body(p_body text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := nullif(btrim(coalesce(p_body, ''), E' \t\r\n'), '');
begin
  if v is null or length(v) < 2 or length(v) > 4000 then
    perform internal.fail('VALIDATION_FAILED', 'words');
  end if;
  return v;
end $$;

create function public.cmd_ticket_open(p_org uuid, p_category text, p_subject text, p_body text, p_campaign uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_subject text := regexp_replace(coalesce(internal.clean_text(p_subject, 160), ''), '\s+', ' ', 'g');
  v_body text;
  v_row public.support_tickets;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if p_org is null and authz.clipper_id() is null or p_org is not null and not (p_org = any (authz.brand_orgs())) then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_category is null or p_category <> all (case when p_org is null then '{clip,reward,withdrawal,account,campaign,other}'::text[] else '{campaign,report,billing,account,other}'::text[] end) then
    perform internal.fail('VALIDATION_FAILED', 'category');
  end if;
  if length(v_subject) < 3 then
    perform internal.fail('VALIDATION_FAILED', 'subject');
  end if;
  v_body := internal.ticket_body(p_body);
  if p_campaign is not null and not exists (
       select 1 from public.campaigns c where c.id = p_campaign
          and (c.org_id = p_org or p_org is null and exists (select 1 from public.campaign_participants p where p.campaign_id = c.id and p.clipper_id = v_uid))) then
    perform internal.fail('NOT_FOUND');
  end if;
  -- The same words sent twice are one ticket.
  perform pg_advisory_xact_lock(hashtextextended('ticket:' || v_uid::text, 0));
  select t.* into v_row from public.support_tickets t join public.ticket_messages m on m.ticket_id = t.id
   where t.opened_by = v_uid and t.org_id is not distinct from p_org and t.subject = v_subject and m.body = v_body and t.created_at > now() - interval '10 minutes' limit 1;
  if found then
    return v_row.id;
  end if;
  perform internal.ticket_limit('ticket_open');
  insert into public.support_tickets (opened_by, org_id, campaign_id, category, subject) values (v_uid, p_org, p_campaign, p_category, v_subject) returning * into v_row;
  insert into public.ticket_messages (ticket_id, author_id, body) values (v_row.id, v_uid, v_body);
  perform internal.audit_write('ticket.opened', 'support_tickets', v_row.id, null, jsonb_build_object('category', p_category, 'org_id', p_org));
  perform internal.ticket_tell_agency(v_row, 'ticket.opened', 'تذكرة دعم جديدة', 'A new support ticket');
  return v_row.id;
end $$;

-- The ticket, locked, and whether the caller stands on the agency's side of it.
create function internal.ticket_for(p_ticket uuid, out v_row public.support_tickets, out v_agency boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_row from public.support_tickets t where t.id = p_ticket for update;
  -- One's own ticket is never answered by oneself as the agency.
  v_agency := v_row.opened_by is distinct from authz.uid() and authz.has_agency_role('community', 'campaign_manager');
  if v_row.id is null or not (v_agency or authz.ticket_writer(v_row.opened_by, v_row.org_id)) then
    perform internal.fail('NOT_FOUND');
  end if;
end $$;

create function public.cmd_ticket_reply(p_ticket uuid, p_body text, p_internal boolean default false) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v record;
  v_row public.support_tickets;
  v_body text := internal.ticket_body(p_body);
  v_internal boolean := coalesce(p_internal, false);
  v_id uuid;
begin
  select * into v from internal.ticket_for(p_ticket);
  v_row := v.v_row;
  if v_internal and not v.v_agency then
    perform internal.fail('FORBIDDEN');
  end if;
  if v_row.status = 'closed' and not v_internal then
    perform internal.fail('INVALID_STATE');
  end if;
  -- A second press of the same button.
  select m.id into v_id from public.ticket_messages m
   where m.ticket_id = p_ticket and m.author_id = authz.uid() and m.body = v_body and m.internal = v_internal and m.at > now() - interval '1 minute' limit 1;
  if found then
    return v_id;
  end if;
  if not v.v_agency then
    perform internal.ticket_limit('ticket_reply');
  end if;
  insert into public.ticket_messages (ticket_id, author_id, body, internal, at) values (p_ticket, authz.uid(), v_body, v_internal, clock_timestamp()) returning id into v_id;
  if v_internal then
    return v_id;
  end if;
  if v.v_agency then
    update public.support_tickets set status = 'pending', waiting_since = null, first_response_at = coalesce(first_response_at, now()),
           assigned_to = coalesce(assigned_to, authz.uid()) where id = p_ticket;
    if not exists (select 1 from public.notifications n where n.user_id = v_row.opened_by and n.read_at is null and n.kind = 'ticket.answered' and n.link = internal.ticket_link(v_row)) then
      perform internal.notify(v_row.opened_by, 'ticket.answered', 'ردّ فريق الوكالة على رسالتك', 'The agency answered your message', internal.ticket_link(v_row));
    end if;
  else
    update public.support_tickets set status = 'open', waiting_since = case when status = 'open' then waiting_since else now() end where id = p_ticket;
    perform internal.ticket_tell_agency(v_row, 'ticket.message', 'رسالة جديدة في تذكرة دعم', 'A new message in a support ticket');
  end if;
  return v_id;
end $$;

create function public.cmd_ticket_assign(p_ticket uuid, p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v record;
begin
  perform internal.require_agency_role('community', 'campaign_manager');
  select * into v from internal.ticket_for(p_ticket);
  if not v.v_agency then
    perform internal.fail('FORBIDDEN');
  end if;
  if (v.v_row).status = 'closed' then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_member is null or p_member = (v.v_row).opened_by or not exists (select 1 from internal.support_members() s where s.user_id = p_member) then
    perform internal.fail('VALIDATION_FAILED', 'member');
  end if;
  if (v.v_row).assigned_to is not distinct from p_member then
    return;
  end if;
  update public.support_tickets set assigned_to = p_member where id = p_ticket;
  perform internal.audit_write('ticket.assigned', 'support_tickets', p_ticket, jsonb_build_object('assigned_to', (v.v_row).assigned_to), jsonb_build_object('assigned_to', p_member));
  if p_member <> authz.uid() then
    perform internal.notify(p_member, 'ticket.assigned', 'أُسندت إليك تذكرة دعم', 'A support ticket was given to you', '/admin/support/' || p_ticket::text);
  end if;
end $$;

create function internal.support_members() returns table (user_id uuid, full_name text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name from public.memberships m join public.organizations o on o.id = m.org_id and o.type = 'agency'
    join public.profiles p on p.id = m.user_id and p.status = 'active'
   where m.roles && '{community,campaign_manager,agency_owner}'::public.member_role[]
$$;
create function public.support_staff() returns table (user_id uuid, full_name text)
language sql stable security definer set search_path = '' as $$
  select s.user_id, s.full_name from internal.support_members() s where authz.has_agency_role('community', 'campaign_manager') order by s.full_name, s.user_id
$$;

-- The writer may say it is solved; the agency may also close it for good.
create function public.cmd_ticket_set_status(p_ticket uuid, p_status public.ticket_status) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v record;
  v_row public.support_tickets;
begin
  select * into v from internal.ticket_for(p_ticket);
  v_row := v.v_row;
  if p_status is null or p_status not in ('resolved', 'closed') then
    perform internal.fail('VALIDATION_FAILED', 'status');
  end if;
  if p_status = 'closed' and not v.v_agency then
    perform internal.fail('FORBIDDEN');
  end if;
  if v_row.status = p_status then
    return;
  end if;
  if v_row.status = 'closed' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.support_tickets set status = p_status, waiting_since = null where id = p_ticket;
  perform internal.audit_write('ticket.' || p_status::text, 'support_tickets', p_ticket, jsonb_build_object('status', v_row.status), jsonb_build_object('status', p_status));
  if v.v_agency and v_row.status <> 'resolved' then
    perform internal.notify(v_row.opened_by, 'ticket.resolved', 'أُنهيت تذكرتك. اكتب فيها إن بقي شيء.', 'Your ticket was marked as solved. Write in it if something is left.', internal.ticket_link(v_row));
  end if;
end $$;

create function public.my_tickets(p_org uuid default null)
returns table (ticket_id uuid, subject text, category text, status public.ticket_status, created_at timestamptz, last_at timestamptz, last_from_agency boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.subject, t.category, t.status, t.created_at, l.at, l.author_id <> t.opened_by
    from public.support_tickets t
   cross join lateral (select m.at, m.author_id from public.ticket_messages m where m.ticket_id = t.id and not m.internal order by m.at desc, m.id limit 1) l
   where t.opened_by = authz.uid() and t.org_id is not distinct from p_org and (p_org is null or p_org = any (authz.brand_orgs()))
   order by l.at desc, t.id limit 200
$$;

create function public.tickets_queue(p_show text default 'open', p_mine boolean default false)
returns table (ticket_id uuid, subject text, category text, status public.ticket_status, writer_name text, client_ar text, client_en text, assigned_name text, assigned_to_me boolean,
               waiting_since timestamptz, created_at timestamptz, last_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.id, t.subject, t.category, t.status, coalesce(case when t.org_id is null then k.display_name end, p.full_name), o.name_ar, o.name_en, a.full_name,
         coalesce(t.assigned_to = authz.uid(), false), t.waiting_since, t.created_at,
         (select max(m.at) from public.ticket_messages m where m.ticket_id = t.id and not m.internal)
    from public.support_tickets t
    join public.profiles p on p.id = t.opened_by
    left join public.clipper_profiles k on k.user_id = t.opened_by
    left join public.organizations o on o.id = t.org_id
    left join public.profiles a on a.id = t.assigned_to
   where authz.has_agency_role('community', 'campaign_manager')
     and case p_show when 'open' then t.status = 'open' when 'pending' then t.status = 'pending' when 'done' then t.status in ('resolved', 'closed') else false end
     and (not coalesce(p_mine, false) or t.assigned_to = authz.uid())
   order by case when p_show = 'open' then coalesce(t.waiting_since, t.created_at) end, t.updated_at desc, t.id
$$;

-- One conversation. The writer reads that the agency answered, never who, and no note of its own.
create function public.ticket_detail(p_ticket uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'subject', t.subject, 'category', t.category, 'status', t.status, 'org_id', t.org_id, 'created_at', t.created_at,
           'campaign', (select jsonb_build_object('id', c.id, 'code', c.code, 'title_ar', c.title_ar, 'title_en', c.title_en) from public.campaigns c where c.id = t.campaign_id),
           'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'body', m.body, 'at', m.at, 'internal', m.internal, 'from_agency', m.author_id <> t.opened_by,
                                 'mine', m.author_id = authz.uid(), 'author', case when s.agency or m.author_id = authz.uid() then p.full_name end) order by m.at, m.id), '[]'::jsonb)
                          from public.ticket_messages m join public.profiles p on p.id = m.author_id where m.ticket_id = t.id and (s.agency or not m.internal)),
           'agency', case when s.agency then jsonb_build_object('writer_id', t.opened_by, 'writer', coalesce(case when t.org_id is null then k.display_name end, w.full_name),
             'is_clipper', t.org_id is null, 'client_ar', o.name_ar, 'client_en', o.name_en, 'assigned_to', t.assigned_to,
             'assigned_name', (select x.full_name from public.profiles x where x.id = t.assigned_to), 'first_response_at', t.first_response_at) end)
    from public.support_tickets t
   cross join lateral (select t.opened_by is distinct from authz.uid() and authz.has_agency_role('community', 'campaign_manager') as agency) s
    join public.profiles w on w.id = t.opened_by
    left join public.clipper_profiles k on k.user_id = t.opened_by
    left join public.organizations o on o.id = t.org_id
   where t.id = p_ticket and (s.agency or authz.ticket_writer(t.opened_by, t.org_id))
$$;

-- ── 7. The learning centre ─────────────────────────────────────────────────
create function public.cmd_article_save(p_id uuid, p_audience public.article_audience, p_title_ar text, p_title_en text, p_body_ar text, p_body_en text, p_sort int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := coalesce(p_id, gen_random_uuid());
  v_title_ar text := internal.clean_text(p_title_ar, 160);
  v_title_en text := internal.clean_text(p_title_en, 160);
  v_body_ar text := internal.clean_text(p_body_ar, 20000);
  v_body_en text := internal.clean_text(p_body_en, 20000);
  v_before jsonb;
begin
  perform internal.require_agency_role('community');
  if v_title_ar is null or length(v_title_ar) < 3 then
    perform internal.fail('VALIDATION_FAILED', 'heading_ar');
  end if;
  if v_body_ar is null or length(v_body_ar) < 10 then
    perform internal.fail('VALIDATION_FAILED', 'text_ar');
  end if;
  if p_audience is null or p_sort is null or p_sort not between 0 and 9999 then
    perform internal.fail('VALIDATION_FAILED', 'sort');
  end if;
  if p_id is not null then
    select jsonb_build_object('title_ar', a.title_ar, 'title_en', a.title_en, 'body_ar', a.body_ar, 'body_en', a.body_en, 'audience', a.audience) into v_before
      from public.learning_articles a where a.id = p_id for update;
    if not found then
      perform internal.fail('NOT_FOUND');
    end if;
    update public.learning_articles set audience = p_audience, title_ar = v_title_ar, title_en = v_title_en, body_ar = v_body_ar, body_en = v_body_en, sort = p_sort where id = p_id;
  else
    insert into public.learning_articles (id, slug, audience, title_ar, title_en, body_ar, body_en, sort)
    values (v_id, 'guide-' || left(replace(v_id::text, '-', ''), 12), p_audience, v_title_ar, v_title_en, v_body_ar, v_body_en, p_sort);
  end if;
  perform internal.audit_write('article.saved', 'learning_articles', v_id, v_before, jsonb_build_object('title_ar', v_title_ar, 'title_en', v_title_en, 'body_ar', v_body_ar, 'body_en', v_body_en, 'audience', p_audience));
  return v_id;
end $$;

create function public.cmd_article_publish(p_id uuid, p_published boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform internal.require_agency_role('community');
  update public.learning_articles set published = p_published where id = p_id and published is distinct from p_published and p_published is not null;
  if not found then
    if not exists (select 1 from public.learning_articles a where a.id = p_id) then
      perform internal.fail('NOT_FOUND');
    end if;
    return;
  end if;
  perform internal.audit_write(case when p_published then 'article.published' else 'article.unpublished' end, 'learning_articles', p_id, null, null);
end $$;

create or replace function public.operations_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_manager boolean := authz.has_agency_role('campaign_manager');
  v_reviewer boolean := authz.has_agency_role('reviewer');
  v_community boolean := authz.has_agency_role('community');
  v_finance boolean := authz.has_agency_role('finance');
  q jsonb := '[]'::jsonb;
begin
  if authz.uid() is null or not authz.is_agency() then
    return null;
  end if;
  if v_reviewer or v_manager then
    q := q || (select jsonb_build_object('queue', 'clips', 'count', count(*), 'since', min(coalesce(k.resubmitted_at, k.submitted_at)))
                 from public.clips k where k.status = any (internal.clip_show_statuses('waiting')));
  end if;
  if v_reviewer then
    q := q || (select jsonb_build_object('queue', 'readings', 'count', count(*), 'since', min(s.created_at))
                 from public.view_snapshots s where s.status = 'recorded');
  end if;
  if v_reviewer or v_community then
    q := q || (select jsonb_build_object('queue', 'accounts', 'count', count(*), 'since', min(a.check_requested_at))
                 from public.social_accounts a where a.verification = 'unverified' and a.check_requested_at is not null);
  end if;
  if v_manager or v_reviewer then
    q := q || (select jsonb_build_object('queue', 'flags', 'count', count(*), 'since', min(f.created_at))
                 from public.fraud_flags f where f.status = 'open');
  end if;
  if v_manager then
    q := q || (select jsonb_build_object('queue', 'appeals', 'count', count(*), 'since', min(a.created_at))
                 from public.appeals a where a.status = 'open')
           || (select jsonb_build_object('queue', 'campaigns', 'count', count(*), 'since',
                        min((select max(e.at) from public.campaign_state_events e where e.campaign_id = c.id and e.to_status = 'in_review')))
                 from public.campaigns c where c.status = 'in_review')
           || (select jsonb_build_object('queue', 'pauses', 'count', count(*), 'since', min(c.pause_requested_at))
                 from public.campaigns c where c.pause_requested_at is not null and c.status = 'active');
  end if;
  if v_manager or v_finance then
    q := q || (select jsonb_build_object('queue', 'funding', 'count', count(*), 'since',
                        min((select max(e.at) from public.campaign_state_events e where e.campaign_id = c.id and e.to_status = 'approved')))
                 from public.campaigns c
                where c.status = 'approved' and internal.campaign_funded_txn(c.id) is null);
  end if;
  if v_finance then
    q := q || (select jsonb_build_object('queue', 'withdrawals', 'count', count(*), 'since', min(w.created_at))
                 from public.withdrawals w where w.status in ('requested', 'approved'))
           || (select jsonb_build_object('queue', 'methods', 'count', count(*), 'since', min(m.created_at))
                 from public.payout_methods m where m.archived_at is null and not m.verified)
           || (select jsonb_build_object('queue', 'refunds', 'count', count(*), 'since', min(r.created_at))
                 from public.refunds r where r.status = 'requested');
  end if;
  if v_community or v_manager then
    q := q || (select jsonb_build_object('queue', 'tickets', 'count', count(*), 'since', min(coalesce(t.waiting_since, t.created_at)))
                 from public.support_tickets t where t.status = 'open')
           || (select jsonb_build_object('queue', 'applications', 'count', count(*), 'since', min(a.created_at))
                 from public.clipper_applications a where a.status = 'pending')
           || (select jsonb_build_object('queue', 'requests', 'count', count(*), 'since', min(i.created_at))
                 from public.inquiries i where i.status = 'new');
  end if;
  return jsonb_build_object(
    'queues', q,
    -- Clips received on each of the last fourteen days, in the agency's own time.
    'daily', case when v_reviewer or v_manager then (
      select jsonb_agg(jsonb_build_object('day', d.day, 'clips', (
               select count(*) from public.clips k
                where k.submitted_at >= (d.day::timestamp at time zone 'Asia/Riyadh')
                  and k.submitted_at < ((d.day + 1)::timestamp at time zone 'Asia/Riyadh'))) order by d.day)
        from (select ((now() at time zone 'Asia/Riyadh')::date - n) as day from generate_series(0, 13) n) d) end,
    'running', case when v_manager or v_finance then coalesce((
      select jsonb_agg(x.item order by x.ends_at, x.id) from (
        select jsonb_build_object('id', c.id, 'code', c.code, 'title_ar', c.title_ar, 'title_en', c.title_en,
                 'client_ar', o.name_ar, 'client_en', o.name_en, 'status', c.status, 'ends_at', c.ends_at, 'manager_name', m.full_name,
                 'budget', c.rewards_budget, 'spent', coalesce(s.spent, 0), 'reserved', coalesce(s.reserved, 0),
                 'remaining', coalesce(s.remaining, 0), 'is_simulated', internal.ledger_is_simulated()) as item, c.ends_at, c.id
          from public.campaigns c join public.organizations o on o.id = c.org_id
          left join public.campaign_stats s on s.campaign_id = c.id
          left join public.profiles m on m.id = c.managed_by
         where c.status in ('active', 'paused') order by c.ends_at, c.id limit 8) x), '[]'::jsonb) end);
end $$;


-- ── 8. Who may call what ───────────────────────────────────────────────────
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
revoke all on all functions in schema authz    from public, anon;

grant execute on function
  authz.clipper_active_in_campaign(uuid), authz.clipper_file(uuid), authz.can_upload_asset(text), authz.can_upload_proof(text),
  authz.ticket_writer(uuid, uuid)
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
  public.cmd_funding_confirm(uuid),
  -- clips and social accounts
  public.cmd_clip_submit(uuid, uuid, text),
  public.cmd_clip_resubmit(uuid, text),
  public.cmd_clip_start_review(uuid),
  public.cmd_clip_review(uuid, public.review_decision, text, text),
  public.cmd_clip_client_review(uuid, public.review_decision, text, text),
  public.cmd_rejection_reason_save(text, public.reason_kind, text, text, boolean, int),
  public.cmd_social_account_add(public.platform_t, text, text),
  public.cmd_social_account_request_check(uuid),
  public.cmd_social_account_verify(uuid, boolean, text),
  public.cmd_social_account_remove(uuid),
  public.my_social_accounts(),
  public.social_accounts_queue(),
  public.clip_review_queue(text, uuid, public.platform_t),
  public.clip_detail(uuid),
  public.clipper_clips(text, uuid),
  public.brand_clips(uuid, text, uuid),
  public.clip_counts(text, uuid, uuid),
  -- views, rewards, flags
  public.cmd_view_proof_prepare(uuid, text, bigint),
  public.cmd_view_reading_record(uuid, bigint, text, text),
  public.cmd_view_reading_approve(uuid, text),
  public.cmd_view_reading_reject(uuid, text),
  public.view_readings_queue(text, uuid),
  public.clips_due_reading(uuid),
  public.view_reading_counts(),
  public.reward_holds_list(text, uuid),
  public.reward_totals(uuid),
  public.cmd_fraud_flag_raise(uuid, text, public.flag_severity, text),
  public.cmd_fraud_flag_escalate(uuid, public.flag_severity, text),
  public.cmd_fraud_flag_resolve(uuid, text, text),
  public.cmd_clip_suspend(uuid, text),
  public.cmd_clip_reinstate(uuid, text),
  public.cmd_clip_reverse(uuid, text, text, text),
  public.fraud_flags_queue(text, uuid),
  public.clip_reward_detail(uuid),
  -- results and appeals
  public.clip_figures(text, uuid[]),
  public.clipper_overview(),
  public.clipper_rewards(text),
  public.clipper_clip_results(uuid),
  public.brand_performance(uuid, uuid),
  public.cmd_appeal_open(uuid, text),
  public.cmd_appeal_withdraw(uuid),
  public.cmd_appeal_decide(uuid, text, text),
  public.appeals_queue(text),
  -- administration
  public.cmd_setting_update(text, jsonb),
  public.settings_list(),
  public.audit_entries(text, uuid, uuid, timestamptz, timestamptz, bigint),
  public.cmd_clipper_ban(uuid, text),
  public.cmd_clipper_unban(uuid, text),
  public.clipper_file(uuid),
  public.operations_overview(),
  public.campaign_managers(),
  public.cmd_campaign_assign_manager(uuid, uuid),
  -- payouts and the books
  public.cmd_payout_method_add(text),
  public.cmd_payout_method_decide(uuid, boolean, text),
  public.cmd_withdrawal_request(bigint, uuid, text),
  public.cmd_withdrawal_approve(uuid),
  public.cmd_withdrawal_pay(uuid, text),
  public.cmd_withdrawal_reject(uuid, text),
  public.cmd_withdrawal_cancel(uuid),
  public.clipper_withdrawals(),
  public.withdrawals_queue(text),
  public.payout_methods_queue(),
  public.cmd_funding_void(uuid, text),
  public.cmd_refund_request(uuid, text, bigint, text, text),
  public.cmd_refund_complete(uuid, text),
  public.cmd_refund_cancel(uuid, text),
  public.refunds_queue(),
  public.clients_refundable(),
  public.invoice_detail(uuid),
  public.client_billing(uuid),
  public.cmd_appeal_pay_owed(uuid),
  public.adjustable_accounts(),
  public.cmd_ledger_adjust(uuid, boolean, bigint, text, text),
  public.ledger_list(public.txn_kind, uuid, timestamptz, timestamptz, int),
  public.cmd_ledger_export(timestamptz, timestamptz),
  public.cmd_reconcile(),
  public.ledger_overview(),
  public.campaign_report(uuid),
  public.campaign_reports_list(uuid),
  public.finance_summary(timestamptz, timestamptz),
  -- notifications, support, learning
  public.my_notifications(text, boolean, int),
  public.my_unread(),
  public.cmd_notifications_read(uuid, text),
  public.notification_templates_list(),
  public.cmd_template_save(text, public.notification_channel, text, text, text, text, boolean),
  public.cmd_template_reset(text, public.notification_channel),
  public.cmd_ticket_open(uuid, text, text, text, uuid),
  public.cmd_ticket_reply(uuid, text, boolean),
  public.cmd_ticket_assign(uuid, uuid),
  public.cmd_ticket_set_status(uuid, public.ticket_status),
  public.my_tickets(uuid),
  public.tickets_queue(text, boolean),
  public.ticket_detail(uuid),
  public.support_staff(),
  public.cmd_article_save(uuid, public.article_audience, text, text, text, text, int),
  public.cmd_article_publish(uuid, boolean)
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text),
  public.cmd_file_attest(text, text, text, bigint),
  public.cmd_file_release(text, text),
  public.upload_orphans(interval),
  public.cmd_run_due_campaigns(),
  public.cmd_run_due_clips(),
  public.cmd_run_due_rewards(),
  public.expired_proofs(),
  public.cmd_proof_removed(uuid),
  public.cmd_run_reconciliation(),
  public.cmd_emails_claim(int),
  public.cmd_email_done(uuid, boolean, text)
to service_role;

