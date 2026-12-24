-- Clip Mode · 0031 · Two rules of the specification that had no screen yet: the proof of a clip's
-- audience (BR-4.7), and a person's request to have their account erased (BR §10).

-- ── The audience condition ─────────────────────────────────────────────────────
-- A recording of the account's own analytics, sent by the clipper and judged by a reviewer.
-- Nothing is verified automatically, and the answer moves no money and stops no decision: the
-- reviewer reads it before deciding on the clip. Closed: read through clip_audience().
create table public.audience_proofs (
  id            uuid primary key default gen_random_uuid(),
  clip_id       uuid not null references public.clips (id) on delete restrict,
  file_id       uuid not null unique references public.files (id) on delete restrict,
  note          text check (note is null or length(note) <= 500),
  status        text not null default 'waiting' check (status in ('waiting', 'accepted', 'refused')),
  submitted_at  timestamptz not null default clock_timestamp(),
  decided_by    uuid references public.profiles (id),
  decided_at    timestamptz,
  decision_note text,
  constraint audience_proofs_decision check (
    (status = 'waiting') = (decided_by is null) and (status = 'waiting') = (decided_at is null)
    and (status <> 'refused' or decision_note is not null))
);
alter table public.audience_proofs enable row level security;
create index audience_proofs_clip on public.audience_proofs (clip_id, submitted_at);
create unique index audience_proofs_one on public.audience_proofs (clip_id) where status in ('waiting', 'accepted');

create function internal.may_send_audience(p_clip uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.clips k
      join public.campaigns c on c.id = k.campaign_id
      join public.clipper_profiles p on p.user_id = k.clipper_id
     where k.id = p_clip and k.clipper_id = p_user and p.status = 'approved'
       and k.status not in ('rejected', 'reversed') and c.audience_rule is not null and c.settled_at is null
       and not exists (select 1 from public.audience_proofs a where a.clip_id = k.id and a.status in ('waiting', 'accepted')))
$$;

create or replace function public.cmd_view_proof_prepare(p_clip uuid, p_mime text, p_size bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clip_status;
  v_path text := p_clip::text || '/' || gen_random_uuid()::text;
  v_expires timestamptz := now() + interval '15 minutes';
begin
  -- A clipper sends one for their own clip, when its campaign asks about the audience (BR-4.7).
  if internal.may_send_audience(p_clip, authz.uid()) then
    -- Counted here and not only in the application: a place holds up to a whole recording.
    perform 1 from public.clipper_profiles k where k.user_id = authz.uid() for no key update;
    if (select count(*) from internal.proof_tickets t where t.user_id = authz.uid() and t.created_at > now() - interval '1 day') >= 10 then
      perform internal.fail('RATE_LIMITED', '3600');
    end if;
  else
    perform internal.require_agency_role('reviewer');
  end if;
  select k.status into v_status from public.clips k where k.id = p_clip;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_mime is null or not p_mime = any (internal.proof_types()) then
    perform internal.fail('FILE_TYPE_NOT_ALLOWED');
  end if;
  if p_size is null or p_size < 1 or p_size > internal.upload_limit_bytes(p_mime) then
    perform internal.fail('FILE_TOO_LARGE');
  end if;
  delete from internal.proof_tickets t
   where t.clip_id = p_clip and t.user_id = authz.uid() and t.expires_at <= now() - interval '1 day'
     and not exists (select 1 from storage.objects o where o.bucket_id = 'view-proofs' and o.name = t.path);
  insert into internal.proof_tickets (path, clip_id, user_id, mime, size_bytes, expires_at)
  values (v_path, p_clip, authz.uid(), p_mime, p_size, v_expires);
  return jsonb_build_object('bucket', 'view-proofs', 'path', v_path,
                            'max_bytes', internal.upload_limit_bytes(p_mime), 'expires_at', v_expires);
end $$;

create or replace function authz.can_upload_proof(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return (authz.has_agency_role('reviewer') or internal.may_send_audience(split_part(p_name, '/', 1)::uuid, authz.uid()))
     and exists (select 1 from internal.proof_tickets t join public.clips k on k.id = t.clip_id
                  where t.path = p_name and t.user_id = authz.uid() and t.expires_at > now()
                    and k.id = split_part(p_name, '/', 1)::uuid and k.status not in ('rejected', 'reversed'));
end $$;

create function public.cmd_audience_proof_submit(p_clip uuid, p_path text, p_note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := internal.lock_own_clipper();
  v_clip public.clips;
  v_check internal.upload_checks;
  v_note text := internal.clean_text(p_note, 500);
  v_file uuid;
  v_id uuid;
begin
  select * into v_clip from public.clips k where k.id = p_clip and k.clipper_id = v_uid for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if not internal.may_send_audience(p_clip, v_uid) then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_path is null or split_part(p_path, '/', 1) <> p_clip::text
     or not exists (select 1 from storage.objects o
                     where o.bucket_id = 'view-proofs' and o.name = p_path and o.owner_id = v_uid::text) then
    perform internal.fail('UPLOAD_NOT_FOUND');
  end if;
  delete from internal.proof_tickets t where t.path = p_path and t.user_id = v_uid and t.clip_id = p_clip;
  if not found then
    perform internal.fail('UPLOAD_NOT_FOUND');
  end if;
  delete from internal.upload_checks u where u.bucket = 'view-proofs' and u.path = p_path returning * into v_check;
  if not found then
    perform internal.fail('UPLOAD_NOT_FOUND');
  end if;
  if not v_check.mime = any (internal.proof_types()) then
    perform internal.fail('FILE_TYPE_NOT_ALLOWED');
  end if;
  -- No owner on the row, as with a reading's proof: only the agency's staff open it.
  insert into public.files (bucket, path, owner_user_id, org_id, campaign_id, mime, size_bytes, purpose)
  values ('view-proofs', p_path, null, null, v_clip.campaign_id, v_check.mime, v_check.size_bytes, 'audience_proof')
  returning id into v_file;
  insert into public.audience_proofs (clip_id, file_id, note) values (p_clip, v_file, v_note) returning id into v_id;
  perform internal.audit_write('audience.sent', 'audience_proofs', v_id, null, jsonb_build_object('clip_id', p_clip));
  perform internal.notify_agency(array['reviewer']::public.member_role[], 'audience.sent',
    'إثبات جمهور بانتظار المراجعة', 'A proof of audience is waiting for review', '/admin/review/' || p_clip::text);
  return v_id;
end $$;

create function public.cmd_audience_proof_decide(p_proof uuid, p_accepted boolean, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.audience_proofs;
  v_note text;
begin
  perform internal.require_agency_role('reviewer', 'campaign_manager');
  select * into v_row from public.audience_proofs a where a.id = p_proof for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_row.status <> 'waiting' then
    perform internal.fail('ALREADY_DECIDED');
  end if;
  if p_accepted is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  v_note := case when p_accepted then internal.clean_text(p_note, 1000) else internal.required_note(p_note) end;
  update public.audience_proofs
     set status = case when p_accepted then 'accepted' else 'refused' end, decided_by = authz.uid(), decided_at = clock_timestamp(), decision_note = v_note
   where id = p_proof;
  perform internal.audit_write(case when p_accepted then 'audience.accepted' else 'audience.refused' end, 'audience_proofs', p_proof,
    null, jsonb_build_object('clip_id', v_row.clip_id, 'note', v_note));
  perform internal.notify((select k.clipper_id from public.clips k where k.id = v_row.clip_id),
    case when p_accepted then 'audience.accepted' else 'audience.refused' end,
    case when p_accepted then 'قُبل إثبات جمهور مقطعك' else 'لم يُقبل إثبات جمهور مقطعك' end,
    case when p_accepted then 'Your proof of audience was accepted' else 'Your proof of audience was not accepted' end,
    '/clipper/clips/' || v_row.clip_id::text);
end $$;

-- For the clip's reviewer and its clipper. Null for anybody else, and where the campaign has no
-- such condition. The clipper is not told who decided, and gets no way to the file.
create function public.clip_audience(p_clip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_agency boolean := authz.has_agency_role('reviewer', 'campaign_manager');
  v_owner uuid;
  v_rule text;
begin
  select k.clipper_id, c.audience_rule #>> '{}' into v_owner, v_rule
    from public.clips k join public.campaigns c on c.id = k.campaign_id where k.id = p_clip;
  if v_uid is null or not found or not (coalesce(v_agency, false) or v_owner = v_uid)
     or (v_rule is null and not exists (select 1 from public.audience_proofs a where a.clip_id = p_clip)) then
    return null;
  end if;
  return jsonb_build_object(
    'rule', v_rule,
    'can_send', internal.may_send_audience(p_clip, v_uid),
    'proofs', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'status', a.status, 'note', a.note, 'submitted_at', a.submitted_at,
               'decided_at', a.decided_at, 'decision_note', a.decision_note,
               'decided_by_name', case when v_agency then p.full_name end,
               'file', case when v_agency and f.removed_at is null then jsonb_build_object('file_id', f.id, 'mime', f.mime, 'size_bytes', f.size_bytes) end) order by a.submitted_at desc)
        from public.audience_proofs a join public.files f on f.id = a.file_id left join public.profiles p on p.id = a.decided_by
       where a.clip_id = p_clip), '[]'::jsonb));
end $$;

-- ── Erasing an account ─────────────────────────────────────────────────────────
-- Anybody but the agency's staff asks from their own account and may take it back until the
-- owner carries it out. What identifies the person goes; what the books, the audit trail and the
-- record of what a client paid for need stays, without a name. Closed.
create table public.erasure_requests (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete restrict,
  status          text not null default 'waiting' check (status in ('waiting', 'cancelled', 'done')),
  requested_at    timestamptz not null default clock_timestamp(),
  closed_at       timestamptz,
  done_by         uuid references public.profiles (id),
  login_closed_at timestamptz,          -- the sign-in itself, removed by the server afterwards
  constraint erasure_requests_closed check ((status = 'waiting') = (closed_at is null) and (status = 'done') = (done_by is not null))
);
alter table public.erasure_requests enable row level security;
create unique index erasure_requests_one on public.erasure_requests (user_id) where status in ('waiting', 'done');

-- What must be finished first: nobody's money, dispute or client is erased with a person.
create function internal.erasure_blocks(p_user uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(b.word order by b.n), '{}') from (
    select 1 as n, 'balance' as word where exists (
      select 1 from public.ledger_accounts a join public.ledger_balances l on l.account_id = a.id where a.clipper_id = p_user and l.balance <> 0)
    union all select 2, 'withdrawal' where exists (
      select 1 from public.withdrawals w where w.clipper_id = p_user and w.status in ('requested', 'approved'))
    union all select 3, 'appeal' where exists (
      select 1 from public.appeals a where a.clipper_id = p_user and (a.status = 'open' or a.owed > a.owed_paid))
    union all select 4, 'campaign' where exists (
      select 1 from public.clips k join public.campaigns c on c.id = k.campaign_id
       where k.clipper_id = p_user and c.settled_at is null and c.status <> 'cancelled')
    union all select 5, 'client' where exists (
      select 1 from public.memberships m
       where m.user_id = p_user and 'brand_owner' = any (m.roles)
         and not exists (select 1 from public.memberships o join public.profiles p on p.id = o.user_id and p.status = 'active'
                          where o.org_id = m.org_id and o.user_id <> p_user and 'brand_owner' = any (o.roles))
         and (exists (select 1 from public.memberships o where o.org_id = m.org_id and o.user_id <> p_user)
              or exists (select 1 from public.campaigns c where c.org_id = m.org_id and c.status not in ('draft', 'cancelled', 'settled'))
              or exists (select 1 from public.ledger_accounts a join public.ledger_balances l on l.account_id = a.id
                          where a.org_id = m.org_id and a.kind in ('client_funding', 'client_refundable') and l.balance <> 0)
              or exists (select 1 from public.refunds r where r.org_id = m.org_id and r.status = 'requested')))
    union all select 6, 'staff' where exists (
      select 1 from public.memberships m join public.organizations o on o.id = m.org_id and o.type = 'agency' where m.user_id = p_user)
  ) b
$$;

create function public.my_erasure() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'requested_at', (select r.requested_at from public.erasure_requests r where r.user_id = authz.uid() and r.status = 'waiting'),
           'blocks', to_jsonb(internal.erasure_blocks(authz.uid())))
   where authz.uid() is not null and not authz.is_agency()
$$;

create function public.cmd_erasure_request() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_id uuid;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  if 'staff' = any (internal.erasure_blocks(v_uid)) then
    perform internal.fail('FORBIDDEN');
  end if;
  insert into public.erasure_requests (user_id) values (v_uid) on conflict (user_id) where status in ('waiting', 'done') do nothing returning id into v_id;
  if v_id is null then
    select r.id into v_id from public.erasure_requests r where r.user_id = v_uid and r.status = 'waiting';
    return v_id;
  end if;
  perform internal.audit_write('erasure.requested', 'erasure_requests', v_id);
  perform internal.notify_agency(array[]::public.member_role[], 'erasure.requested',
    'طلب حذف حساب', 'A request to erase an account', '/admin/deletions');
  return v_id;
end $$;

create function public.cmd_erasure_cancel() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  update public.erasure_requests set status = 'cancelled', closed_at = clock_timestamp()
   where user_id = authz.uid() and status = 'waiting' returning id into v_id;
  if v_id is null then
    perform internal.fail('INVALID_STATE');
  end if;
  perform internal.audit_write('erasure.cancelled', 'erasure_requests', v_id);
end $$;

-- The owner's list. Once an account is erased its row no longer says whose it was.
create function public.erasure_requests_list() returns table (
  request_id uuid, user_id uuid, full_name text, email text, clipper boolean, clients text[],
  status text, requested_at timestamptz, closed_at timestamptz, login_closed boolean, blocks text[])
language sql stable security definer set search_path = '' as $$
  select r.id, r.user_id, p.full_name, case when r.status = 'waiting' then u.email::text end,
         exists (select 1 from public.clipper_profiles k where k.user_id = r.user_id),
         array(select o.name_ar from public.memberships m join public.organizations o on o.id = m.org_id where m.user_id = r.user_id order by o.name_ar),
         r.status, r.requested_at, r.closed_at, r.login_closed_at is not null,
         case when r.status = 'waiting' then internal.erasure_blocks(r.user_id) else '{}' end
    from public.erasure_requests r join public.profiles p on p.id = r.user_id left join auth.users u on u.id = r.user_id
   where (select authz.is_owner()) and r.status <> 'cancelled'
   order by (r.status = 'waiting') desc, (r.login_closed_at is null) desc, coalesce(r.closed_at, r.requested_at) desc
   limit 200
$$;

-- Cannot be undone. Answers whose sign-in the server then removes (cmd_login_closed).
create function public.cmd_account_erase(p_request uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.erasure_requests;
  v_user uuid;
  v_email extensions.citext;
  v_gone constant text := 'حساب محذوف';
begin
  perform internal.require_agency_role(variadic array[]::public.member_role[]);
  perform internal.require_recent_auth();
  select r.user_id into v_user from public.erasure_requests r where r.id = p_request;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  -- The person first, as every command of theirs does: nothing new begins while this runs.
  perform 1 from public.profiles p where p.id = v_user for update;
  perform 1 from public.clipper_profiles k where k.user_id = v_user for update;
  select * into v_row from public.erasure_requests r where r.id = p_request for update;
  if v_row.status <> 'waiting' then
    perform internal.fail('INVALID_STATE');
  end if;
  if cardinality(internal.erasure_blocks(v_user)) > 0 then
    perform internal.fail('ERASURE_BLOCKED');
  end if;
  select u.email into v_email from auth.users u where u.id = v_user;

  update public.profiles set full_name = v_gone, phone = null, avatar_file_id = null, status = 'deactivated' where id = v_user;
  update public.clipper_profiles
     set display_name = v_gone, country = null, city = null, bio = null, suspension_reason = null,
         status = case when status = 'banned' then status else 'suspended' end
   where user_id = v_user;
  update public.clipper_applications set answers = '{}', sample_links = '{}', decision_note = null where user_id = v_user;
  -- Forty letters: longer than a name can be on any platform, so it is nobody's.
  update public.social_accounts
     set handle = 'deleted.' || replace(id::text, '-', ''), platform_user_id = null, verification_code = null, oauth_token_ref = null, check_note = null
   where clipper_id = v_user;
  update public.payout_methods
     set holder_name = v_gone, iban_encrypted = case when kind = 'iban' then '\x00'::bytea end, iban_last4 = case when kind = 'iban' then '0000' end,
         decision_note = null, archived_at = coalesce(archived_at, now())
   where clipper_id = v_user;
  update public.campaign_participants set status = 'left' where clipper_id = v_user and status = 'joined';
  update public.clips set resubmit_note = null where clipper_id = v_user and resubmit_note is not null;
  update public.appeals set body = '———' where clipper_id = v_user;
  update public.audience_proofs a set note = null from public.clips k where k.id = a.clip_id and k.clipper_id = v_user;
  -- Their own conversations with support. What they wrote for a client stays that client's.
  update public.ticket_messages m set body = '———' from public.support_tickets t where t.id = m.ticket_id and t.opened_by = v_user and t.org_id is null;
  update public.support_tickets set subject = '———', status = 'closed', waiting_since = null where opened_by = v_user and org_id is null;
  delete from public.notifications where user_id = v_user;
  delete from public.memberships where user_id = v_user;
  delete from public.session_activity where user_id = v_user;
  update public.invitations set email = ('erased-' || id::text || '@invalid')::extensions.citext where email = v_email;
  update public.inquiries set full_name = v_gone, email = ('erased-' || id::text || '@invalid')::extensions.citext, phone = null, org_name = null, details = '{}', note = null
   where email = v_email;

  update public.erasure_requests set status = 'done', closed_at = clock_timestamp(), done_by = authz.uid() where id = p_request;
  perform internal.audit_write('erasure.done', 'erasure_requests', p_request);
  return v_user;
end $$;

-- The server removed the sign-in, or found it gone.
create function public.cmd_login_closed(p_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.erasure_requests set login_closed_at = clock_timestamp() where user_id = p_user and status = 'done' and login_closed_at is null;
  return found;
end $$;

-- ── Proofs past their time ─────────────────────────────────────────────────────
-- As before, now also the proofs of audience; those of an erased person go at once.
create or replace function public.expired_proofs() returns table (file_id uuid, bucket text, path text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.bucket, f.path
    from (select s.evidence_file_id as file, s.clip_id, false as personal from public.view_snapshots s where s.evidence_file_id is not null
          union all select a.file_id, a.clip_id, true from public.audience_proofs a) e
    join public.files f on f.id = e.file
    join public.clips k on k.id = e.clip_id
    join public.campaigns c on c.id = k.campaign_id
   where f.bucket = 'view-proofs' and f.removed_at is null
     and (c.settled_at < now() - make_interval(months => internal.setting_int('evidence_retention_months', 6))
          or (e.personal and exists (select 1 from public.erasure_requests r where r.user_id = k.clipper_id and r.status = 'done')))
     and not exists (select 1 from public.appeals a where a.clip_id = k.id and a.status = 'open')
   order by c.settled_at, f.id
   limit 50
$$;

create or replace function internal.notification_events() returns table (kind text, panel text, has_code boolean)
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
    ('audience.accepted', 'clipper', false), ('audience.refused', 'clipper', false),
    ('audience.sent', 'admin', false), ('erasure.requested', 'admin', false),
    ('ticket.answered', 'both', false), ('ticket.resolved', 'both', false)
$$;

-- ── Who may call what ──────────────────────────────────────────────────────────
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
  public.clip_review_queue(text, uuid, public.platform_t, int, int),
  public.clip_detail(uuid),
  public.clipper_clips(text, uuid),
  public.brand_clips(uuid, text, uuid),
  public.clip_counts(text, uuid, uuid),
  -- views, rewards, flags
  public.cmd_view_proof_prepare(uuid, text, bigint),
  public.cmd_view_reading_record(uuid, bigint, text, text),
  public.cmd_view_reading_approve(uuid, text),
  public.cmd_view_reading_reject(uuid, text),
  public.view_readings_queue(text, uuid, int, int),
  public.clips_due_reading(uuid, int, int),
  public.view_reading_counts(),
  public.reward_holds_list(text, uuid, int, int),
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
  public.cmd_article_publish(uuid, boolean),
  -- readings from the platforms
  public.platform_sync_status(),
  -- the audience condition, and erasing an account
  public.clip_audience(uuid),
  public.cmd_audience_proof_submit(uuid, text, text),
  public.cmd_audience_proof_decide(uuid, boolean, text),
  public.my_erasure(),
  public.erasure_requests_list(),
  public.cmd_erasure_request(),
  public.cmd_erasure_cancel(),
  public.cmd_account_erase(uuid)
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
  public.cmd_email_done(uuid, boolean, text),
  public.cmd_platform_reads_claim(public.platform_t, int),
  public.cmd_platform_read_done(uuid, bigint, boolean, text),
  public.cmd_login_closed(uuid)
to service_role;

