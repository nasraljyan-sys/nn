-- Clip Mode · 0019 · Clips: review, the client's opinion, resubmission, expiry, readers
-- (second half of the clip module).
--
-- BUSINESS-RULES §3.5 – §3.8. The agency decides on a clip; where the campaign asks for it the
-- client gives an opinion, which decides nothing; a clip sent back is resubmitted within the
-- time to fix, or closed as rejected when that time runs out.
--
--   1. the record of decisions: who reads it, and the one row nobody signs;
--   2. small questions the commands and the readers share;
--   3. the commands: start a review, decide, give the client's opinion, resubmit, save a reason;
--   4. the time to fix runs out: the task and its schedule;
--   5. the readers of clips;
--   6. who may call what — the whole list, for both halves of the module.
--
-- Every command asks who is calling before anything else, and asks it of the memberships and
-- the roles as they are now: having decided, opened or given an opinion on a clip yesterday
-- gives nothing today.

-- ── 1. The record of decisions ─────────────────────────────────────────────
-- A clip closed because its time to fix ran out is rejected by nobody: that row, and no
-- other, carries no reviewer (BR-3.6).
alter table public.clip_reviews alter column reviewer_id drop not null;
alter table public.clip_reviews add constraint clip_reviews_reviewer_present check (
  reviewer_id is not null or (reviewer_side = 'agency' and decision = 'reject' and reason_code = 'R6')
);
-- Rows written one after another in one transaction keep their order by time.
alter table public.clip_reviews alter column at set default clock_timestamp();

-- The table holds who decided, what the client's people wrote, and what was written to the
-- clipper. A policy filters rows, not columns, so nobody outside the agency reads it directly
-- any more: the clipper and the client's members get what is theirs from clip_detail(),
-- clipper_clips() and brand_clips() — without a reviewer's id or name, and, for the client,
-- without the note written to the clipper.
drop policy clip_reviews_read on public.clip_reviews;
create policy clip_reviews_read on public.clip_reviews for select to authenticated using (
  (select authz.is_agency())
);

-- ── 2. Shared questions ────────────────────────────────────────────────────
-- A round is everything since the clip was last submitted or resubmitted. The client's
-- opinion is the latest one of the round at hand; an opinion on an earlier round is history.
create function internal.clip_opinion(p_clip uuid, p_since timestamptz) returns public.review_decision
language sql stable security definer set search_path = '' as $$
  select r.decision from public.clip_reviews r
   where r.clip_id = p_clip and r.reviewer_side = 'brand' and r.at >= p_since
   order by r.at desc, r.id desc
   limit 1
$$;

-- The reason code of the agency's latest decision (null for an acceptance, and while none).
-- Only the decisions of a review count: a suspension's or a reinstatement's reason is internal.
create function internal.clip_reason(p_clip uuid) returns text
language sql stable security definer set search_path = '' as $$
  select r.reason_code from public.clip_reviews r
   where r.clip_id = p_clip and r.reviewer_side = 'agency'
     and r.decision in ('approve', 'request_changes', 'reject')
   order by r.at desc, r.id desc
   limit 1
$$;

-- The states a filter word of the lists stands for. An unknown word stands for none.
create function internal.clip_show_statuses(p_show text) returns public.clip_status[]
language sql immutable set search_path = '' as $$
  select case p_show
    when 'all'           then enum_range(null::public.clip_status)
    when 'waiting'       then '{submitted,in_review}'::public.clip_status[]
    when 'needs_changes' then '{needs_changes}'::public.clip_status[]
    when 'approved'      then '{approved}'::public.clip_status[]
    when 'rejected'      then '{rejected}'::public.clip_status[]
    else '{}'::public.clip_status[]
  end
$$;

-- The reason given with a change request or a rejection (BR-3.5): a code that exists, is in
-- use, and is of a kind that fits the decision. R6 is the task's own and is never chosen by
-- hand. The code is compared as it was sent; nothing is trimmed or guessed. The row is read
-- "for share", so a change of its kind being saved at this moment is waited for.
create function internal.clip_reason_for(p_code text, p_kinds public.reason_kind[]) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_reason public.rejection_reasons;
begin
  select * into v_reason from public.rejection_reasons r where r.code = p_code for share;
  if not found or not v_reason.active or v_reason.code = 'R6' or not (v_reason.kind = any (p_kinds)) then
    perform internal.fail('REASON_INVALID');
  end if;
  return v_reason.code;
end $$;

-- ── 3. Commands ────────────────────────────────────────────────────────────
-- "I am looking at this one": a soft claim that shows who opened a clip and holds nobody
-- back — anyone who reviews may still decide it. A clip somebody is already on is left as it is.
create function public.cmd_clip_start_review(p_clip uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.clips;
begin
  perform internal.require_agency_role('reviewer', 'campaign_manager');
  select * into v_row from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_row.status not in ('submitted', 'in_review') then
    perform internal.fail('INVALID_STATE');
  end if;
  if v_row.status = 'in_review' and v_row.review_started_by is not null then
    return;
  end if;
  if v_row.status = 'submitted' then
    perform internal.clip_transition(p_clip, 'in_review');
  end if;
  update public.clips set review_started_by = authz.uid(), review_started_at = clock_timestamp() where id = p_clip;
  perform internal.audit_write('clip.review_started', 'clips', p_clip,
    jsonb_build_object('status', v_row.status), jsonb_build_object('status', 'in_review'));
end $$;

-- BR-3.5: accept, ask for a change, or reject. The last two need a reason code and a sentence.
-- A round is decided once: the clip is locked and must still be waiting, so the second of two
-- reviewers deciding at the same moment is refused. The row names its reviewer (BR-1.2 will
-- ask who accepted a clip).
create function public.cmd_clip_review(
  p_clip        uuid,
  p_decision    public.review_decision,
  p_reason_code text default null,
  p_note        text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.clips;
  v_note text;
  v_code text;
  v_to public.clip_status;
  v_action text;
  v_title_ar text;
  v_title_en text;
begin
  perform internal.require_agency_role('reviewer', 'campaign_manager');
  select * into v_row from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_decision is null or p_decision not in ('approve', 'request_changes', 'reject') then
    perform internal.fail('VALIDATION_FAILED', 'decision');
  end if;
  v_note := internal.clean_text(p_note, 1000);
  if p_decision <> 'approve' then
    if coalesce(btrim(p_reason_code), '') = '' or v_note is null or length(v_note) < 3 then
      perform internal.fail('REASON_REQUIRED');
    end if;
    v_code := internal.clip_reason_for(p_reason_code,
      case when p_decision = 'request_changes' then '{fixable}'::public.reason_kind[] else '{reject,fraud}'::public.reason_kind[] end);
  end if;
  if v_row.status not in ('submitted', 'in_review') then
    perform internal.fail('INVALID_STATE');
  end if;

  if p_decision = 'approve' then
    v_to := 'approved'; v_action := 'clip.approved';
    v_title_ar := 'قُبل مقطعك'; v_title_en := 'Your clip was accepted';
  elsif p_decision = 'request_changes' then
    v_to := 'needs_changes'; v_action := 'clip.changes_requested';
    v_title_ar := 'مقطعك بحاجة لتعديل'; v_title_en := 'Your clip needs a change';
  else
    v_to := 'rejected'; v_action := 'clip.rejected';
    v_title_ar := 'رُفض مقطعك'; v_title_en := 'Your clip was rejected';
  end if;

  insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note)
  values (p_clip, authz.uid(), 'agency', p_decision, v_code, v_note);
  perform internal.clip_transition(p_clip, v_to);
  if v_to = 'needs_changes' then
    -- The next round starts with nobody on it.
    update public.clips set review_started_by = null, review_started_at = null where id = p_clip;
  end if;
  perform internal.audit_write(v_action, 'clips', p_clip,
    jsonb_build_object('status', v_row.status), jsonb_build_object('status', v_to, 'reason_code', v_code));
  -- BR §9: the clipper, and nobody else, is told of every decision on their clip.
  perform internal.notify(v_row.clipper_id, v_action, v_title_ar, v_title_en, '/clipper/clips/' || p_clip::text);
end $$;

-- BR-3.7: where the campaign asks for it, the client's owner and the members who review clips
-- say whether they would accept a clip. It is an opinion: it is recorded, the agency sees it,
-- and it never changes the clip. It is taken only while the agency has not decided; a later
-- opinion in the same round replaces the earlier one.
create function public.cmd_clip_client_review(
  p_clip        uuid,
  p_decision    public.review_decision,
  p_reason_code text default null,
  p_note        text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_campaign uuid;
  v_asks boolean;
  v_status public.clip_status;
  v_note text;
  v_code text;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select k.campaign_id, c.client_can_review into v_campaign, v_asks
    from public.clips k join public.campaigns c on c.id = k.campaign_id
   where k.id = p_clip;
  -- A clip of somebody else's campaign does not exist. A member of a client on hold belongs
  -- to no client (authz.brand_orgs).
  if v_campaign is null or not (authz.brand_campaign(v_campaign) or authz.is_agency()) then
    perform internal.fail('NOT_FOUND');
  end if;
  if not authz.brand_campaign_with(v_campaign, 'review_clips') then
    perform internal.fail('FORBIDDEN');
  end if;
  -- The client's word is not taken from someone with a stake on the other side, member or not:
  -- agency staff, who decide (asked whatever the strength of the session, so that skipping the
  -- second step does not turn a reviewer into the client), and whoever takes or took part in
  -- this campaign as a clipper — on their own clip or on a competitor's.
  if cardinality(authz._agency_roles_raw()) > 0
     or authz.clipper_in_campaign(v_campaign)
     or exists (select 1 from public.clips k where k.campaign_id = v_campaign and k.clipper_id = authz.uid()) then
    perform internal.fail('FORBIDDEN');
  end if;
  if not v_asks then
    perform internal.fail('CLIENT_REVIEW_OFF');
  end if;
  if p_decision is null or p_decision not in ('approve', 'reject') then
    perform internal.fail('VALIDATION_FAILED', 'decision');
  end if;
  v_note := internal.clean_text(p_note, 1000);
  if p_decision = 'reject' then
    if coalesce(btrim(p_reason_code), '') = '' or v_note is null or length(v_note) < 3 then
      perform internal.fail('REASON_REQUIRED');
    end if;
    v_code := internal.clip_reason_for(p_reason_code, '{reject}'::public.reason_kind[]);
  end if;
  -- Locked like a decision, so an opinion never lands on a round the agency has just closed.
  select k.status into v_status from public.clips k where k.id = p_clip for update;
  if v_status not in ('submitted', 'in_review') then
    perform internal.fail('INVALID_STATE');
  end if;

  insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note)
  values (p_clip, authz.uid(), 'brand', p_decision, v_code, v_note);
  perform internal.audit_write('clip.client_opinion', 'clips', p_clip, null,
    jsonb_build_object('decision', p_decision, 'reason_code', v_code));
end $$;

-- BR-3.6: the same clip, sent back after a change request, while the time to fix runs. The
-- address, the instructions version and the moment of the first submission stay (BR-2.12,
-- BR-4.5). The campaign's state does not matter, nor whether the clipper is still in it
-- (BR-3.8); the clipper's own standing does (BR-8.4).
create function public.cmd_clip_resubmit(p_clip uuid, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_row public.clips;
  v_standing public.clipper_status;
  v_note text;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_row from public.clips k where k.id = p_clip and k.clipper_id = v_uid for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  -- "for share": a suspension being written at this moment is waited for.
  select p.status into v_standing from public.clipper_profiles p where p.user_id = v_uid for share;
  if v_standing is distinct from 'approved' then
    perform internal.fail('CLIPPER_NOT_APPROVED');
  end if;
  if v_row.status <> 'needs_changes' then
    perform internal.fail('INVALID_STATE');
  end if;
  -- Closed at the deadline itself, whether or not the task has come by yet.
  if v_row.fix_deadline <= clock_timestamp() then
    perform internal.fail('FIX_WINDOW_CLOSED');
  end if;
  v_note := internal.clean_text(p_note, 1000);

  perform internal.clip_transition(p_clip, 'in_review');
  update public.clips
     set resubmitted_at = clock_timestamp(), resubmission_count = resubmission_count + 1, resubmit_note = v_note,
         review_started_by = null, review_started_at = null
   where id = p_clip;
  perform internal.audit_write('clip.resubmitted', 'clips', p_clip,
    jsonb_build_object('status', 'needs_changes'),
    jsonb_build_object('status', 'in_review', 'resubmission_count', v_row.resubmission_count + 1));
  perform internal.notify_awaiting_opinion(v_row.campaign_id);
end $$;

-- The list of reasons is the agency's to edit (BUSINESS-RULES §3, "initial, editable").
-- What history relies on stays: the kind of a code that a decision already carries, and R6,
-- which the task below uses.
create function public.cmd_rejection_reason_save(
  p_code     text,
  p_kind     public.reason_kind,
  p_label_ar text,
  p_label_en text,
  p_active   boolean,
  p_sort     int
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.rejection_reasons;
  v_ar text;
  v_en text;
begin
  perform internal.require_agency_role('campaign_manager');
  if p_code is null or p_code !~ '^[A-Z][0-9]{1,2}$' then
    perform internal.fail('VALIDATION_FAILED', 'code');
  end if;
  if p_kind is null or p_active is null or p_sort is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  v_ar := internal.clean_text(p_label_ar, 120);
  v_en := internal.clean_text(p_label_en, 120);
  -- At least three characters: the label of R6 is written as the note of an expired clip.
  if v_ar is null or length(v_ar) < 3 then
    perform internal.fail('VALIDATION_FAILED', 'label_ar');
  end if;
  if v_en is null or length(v_en) < 3 then
    perform internal.fail('VALIDATION_FAILED', 'label_en');
  end if;

  select * into v_old from public.rejection_reasons r where r.code = p_code for update;
  if found then
    if v_old.kind <> p_kind
       and (p_code = 'R6' or exists (select 1 from public.clip_reviews r where r.reason_code = p_code)) then
      perform internal.fail('INVALID_STATE', 'kind');
    end if;
    if p_code = 'R6' and not p_active then
      perform internal.fail('INVALID_STATE', 'active');
    end if;
  end if;
  insert into public.rejection_reasons (code, kind, label_ar, label_en, active, sort)
  values (p_code, p_kind, v_ar, v_en, p_active, p_sort)
  on conflict (code) do update
    set kind = excluded.kind, label_ar = excluded.label_ar, label_en = excluded.label_en,
        active = excluded.active, sort = excluded.sort;
  perform internal.audit_write('rejection_reason.saved', 'rejection_reasons', null,
    case when v_old.code is not null then to_jsonb(v_old) end,
    jsonb_build_object('code', p_code, 'kind', p_kind, 'label_ar', v_ar, 'label_en', v_en, 'active', p_active, 'sort', p_sort));
end $$;

-- ── 4. The time to fix runs out ────────────────────────────────────────────
-- BR-3.6: a clip still awaiting its fix at the deadline is rejected with R6, by nobody, and
-- its clipper is told. Whatever the campaign's state: a clip must never wait for ever, or its
-- campaign could not be settled (BR-2.8). Running it again changes nothing.
--
-- Against a resubmission arriving at the same moment: a clip whose row is locked is passed
-- over ("skip locked") and, once locked here, is looked at again as it then is — so exactly
-- one of the two happens. The counters' rows of everything this run touches are locked
-- before the first clip is closed, in one order, so that a run over several clips cannot
-- wait in a circle with a decision or a submission on one of them.
create function internal.clips_run_due() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_ids uuid[];
  v_id uuid;
  v_clip public.clips;
  v_note text;
begin
  select array_agg(d.id) into v_ids
    from (select k.id from public.clips k
           where k.status = 'needs_changes' and k.fix_deadline <= now()
           order by k.id
             for update skip locked) d;
  if v_ids is null then
    return 0;
  end if;
  perform 1 from public.campaign_stats s
    where s.campaign_id in (select k.campaign_id from public.clips k where k.id = any (v_ids))
    order by s.campaign_id for update;
  perform 1 from public.clipper_stats s
    where s.clipper_id in (select k.clipper_id from public.clips k where k.id = any (v_ids))
    order by s.clipper_id for update;

  select r.label_ar into v_note from public.rejection_reasons r where r.code = 'R6';
  foreach v_id in array v_ids loop
    insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note)
    values (v_id, null, 'agency', 'reject', 'R6', v_note);
    v_clip := internal.clip_transition(v_id, 'rejected');
    perform internal.audit_write('clip.expired', 'clips', v_id,
      jsonb_build_object('status', 'needs_changes'), jsonb_build_object('status', 'rejected', 'reason_code', 'R6'));
    perform internal.notify(v_clip.clipper_id, 'clip.expired',
      'انتهت مهلة تعديل مقطعك', 'The time to fix your clip ran out', '/clipper/clips/' || v_id::text);
  end loop;
  return cardinality(v_ids);
end $$;

-- For a scheduler outside the database (the application server's secret key only).
create function public.cmd_run_due_clips() returns int
language sql security definer set search_path = '' as $$
  select internal.clips_run_due()
$$;

-- Where the database has its own scheduler, the task runs every five minutes. Scheduling
-- under a name replaces a job of that name, so there is one however often this is applied.
do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron')
     and current_database() = coalesce(nullif(current_setting('cron.database_name', true), ''), 'postgres') then
    create extension if not exists pg_cron;
    perform cron.schedule('clipmode-clips-due', '*/5 * * * *', 'select internal.clips_run_due()');
  end if;
exception when others then
  raise notice 'pg_cron is not usable here (%); cmd_run_due_clips() must be called by another scheduler', sqlerrm;
end $$;

-- ── 5. Readers ─────────────────────────────────────────────────────────────
-- Each answers its audience as it is now and gives nobody else a row. None has a limit of
-- its own: the application asks for a page with a range.
--   waiting_since  the start of the round at hand: the resubmission, else the submission;
--   opinion        the client's latest opinion of that round, or null;
--   reason_code    of the agency's latest decision, or null.

-- The agency's queue, for the people who review: the clip waiting longest comes first.
create function public.clip_review_queue(
  p_show     text default 'waiting',
  p_campaign uuid default null,
  p_platform public.platform_t default null
) returns table (
  clip_id uuid, status public.clip_status, platform public.platform_t, url text,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text,
  clipper_name text, handle text, submitted_at timestamptz, waiting_since timestamptz, resubmission_count int,
  review_started_at timestamptz, review_started_by_name text, review_started_by_me boolean,
  fix_deadline timestamptz, decided_at timestamptz, client_can_review boolean,
  opinion public.review_decision, reason_code text
)
language sql stable security definer set search_path = '' as $$
  select k.id, k.status, k.platform, k.url, c.id, c.code, c.title_ar, c.title_en,
         p.display_name, a.handle, k.submitted_at, coalesce(k.resubmitted_at, k.submitted_at), k.resubmission_count,
         k.review_started_at, s.full_name, coalesce(k.review_started_by = authz.uid(), false),
         k.fix_deadline, k.decided_at, c.client_can_review,
         internal.clip_opinion(k.id, coalesce(k.resubmitted_at, k.submitted_at)), internal.clip_reason(k.id)
    from public.clips k
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = k.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join public.profiles s on s.id = k.review_started_by
   where authz.has_agency_role('reviewer', 'campaign_manager')
     and k.status = any (internal.clip_show_statuses(p_show))
     and (p_campaign is null or k.campaign_id = p_campaign)
     and (p_platform is null or k.platform = p_platform)
   order by coalesce(k.resubmitted_at, k.submitted_at), k.id
$$;

-- One clip with its history, for the people who review (`audience` 'agency') and for the
-- clip's own clipper, in any standing ('clipper'). Null for everyone else, the client
-- included: the client's list carries all it may know.
--
-- The clipper gets the agency's decisions with their reasons and notes, never who took them,
-- nothing of the client's opinion, and no suspension or reinstatement, whose note is the
-- agency's own. The instructions are those of the clip's own version,
-- with the columns a clipper may read (never the commercial terms).
create function public.clip_detail(p_clip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_clip public.clips;
  v_campaign public.campaigns;
  v_account public.social_accounts;
  v_agency boolean;
  v_result jsonb;
begin
  if v_uid is null then
    return null;
  end if;
  select * into v_clip from public.clips k where k.id = p_clip;
  if not found then
    return null;
  end if;
  v_agency := authz.has_agency_role('reviewer', 'campaign_manager');
  if not v_agency and v_clip.clipper_id <> v_uid then
    return null;
  end if;
  select * into v_campaign from public.campaigns c where c.id = v_clip.campaign_id;
  select * into v_account from public.social_accounts a where a.id = v_clip.social_account_id;

  v_result := jsonb_build_object(
    'audience', case when v_agency then 'agency' else 'clipper' end,
    'clip', jsonb_build_object(
      'id', v_clip.id, 'status', v_clip.status, 'platform', v_clip.platform, 'url', v_clip.url,
      'submitted_at', v_clip.submitted_at, 'resubmitted_at', v_clip.resubmitted_at,
      'resubmission_count', v_clip.resubmission_count, 'fix_deadline', v_clip.fix_deadline,
      'decided_at', v_clip.decided_at, 'terms_version', v_clip.terms_version, 'is_demo', v_clip.is_demo),
    'campaign', jsonb_build_object(
      'id', v_campaign.id, 'title_ar', v_campaign.title_ar, 'title_en', v_campaign.title_en,
      'status', v_campaign.status, 'platforms', to_jsonb(v_campaign.platforms)),
    'account', jsonb_build_object(
      'id', v_account.id, 'platform', v_account.platform, 'handle', v_account.handle,
      'profile_url', internal.social_profile_url(v_account.platform, v_account.handle)),
    'instructions', (
      select jsonb_build_object(
               'campaign_id', t.campaign_id, 'version', t.version, 'body_ar', t.body_ar, 'body_en', t.body_en,
               'requirements', t.requirements, 'change_note', t.change_note, 'published_at', t.published_at)
        from public.campaign_terms_versions t
       where t.campaign_id = v_clip.campaign_id and t.version = v_clip.terms_version),
    'resubmit_note', v_clip.resubmit_note,
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object(
               'at', r.at,
               'side', case when r.reviewer_id is null then 'system' else r.reviewer_side::text end,
               'decision', r.decision, 'reason_code', r.reason_code,
               'reason_label_ar', x.label_ar, 'reason_label_en', x.label_en,
               'note', r.note,
               'by_name', case when v_agency then w.full_name end,
               'by_system', r.reviewer_id is null) order by r.at, r.id)
        from public.clip_reviews r
        left join public.rejection_reasons x on x.code = r.reason_code
        left join public.profiles w on w.id = r.reviewer_id
       where r.clip_id = v_clip.id and (v_agency
              or (r.reviewer_side = 'agency' and r.decision in ('approve', 'request_changes', 'reject')))), '[]'::jsonb));

  if not v_agency then
    -- A clipper cannot read the settings, and should not work out alone whether the time to
    -- fix still runs.
    return v_result || jsonb_build_object(
      'fix_window_hours', internal.setting_int('fix_window_hours', 72),
      'can_resubmit', v_clip.status = 'needs_changes' and coalesce(v_clip.fix_deadline > now(), true)
                      and authz.clipper_approved());
  end if;
  v_result := jsonb_set(v_result, '{campaign}', (v_result -> 'campaign')
    || jsonb_build_object('code', v_campaign.code, 'client_can_review', v_campaign.client_can_review));
  v_result := jsonb_set(v_result, '{account}', (v_result -> 'account')
    || jsonb_build_object('verified_at', v_account.verified_at));
  return v_result || jsonb_build_object(
    'clipper', (select jsonb_build_object('id', p.user_id, 'display_name', p.display_name, 'status', p.status)
                  from public.clipper_profiles p where p.user_id = v_clip.clipper_id),
    'link_named_account', v_clip.link_named_account,
    'review_started_at', v_clip.review_started_at,
    'review_started_by_name', (select s.full_name from public.profiles s where s.id = v_clip.review_started_by),
    'review_started_by_me', coalesce(v_clip.review_started_by = v_uid, false),
    'opinion', internal.clip_opinion(v_clip.id, coalesce(v_clip.resubmitted_at, v_clip.submitted_at)));
end $$;

-- The calling clipper's own clips, in any standing, newest first — also those of a campaign
-- that was cancelled, which the clipper's list of campaigns no longer shows.
create function public.clipper_clips(p_show text default 'all', p_campaign uuid default null)
returns table (
  clip_id uuid, status public.clip_status, platform public.platform_t, url text, handle text,
  campaign_id uuid, campaign_title_ar text, campaign_title_en text,
  submitted_at timestamptz, waiting_since timestamptz, fix_deadline timestamptz, decided_at timestamptz, reason_code text
)
language sql stable security definer set search_path = '' as $$
  select k.id, k.status, k.platform, k.url, a.handle, c.id, c.title_ar, c.title_en,
         k.submitted_at, coalesce(k.resubmitted_at, k.submitted_at), k.fix_deadline, k.decided_at, internal.clip_reason(k.id)
    from public.clips k
    join public.campaigns c on c.id = k.campaign_id
    join public.social_accounts a on a.id = k.social_account_id
   where k.clipper_id = authz.uid()
     and k.status = any (internal.clip_show_statuses(p_show))
     and (p_campaign is null or k.campaign_id = p_campaign)
   order by k.submitted_at desc, k.id
$$;

-- The clips of one client's campaigns, for the members of that client while it is active.
-- Of the clipper it carries the visible handle and nothing else (DATABASE-SCHEMA §9): no
-- person, no account id, no code, no note. `awaiting_opinion`: the campaign asks for the
-- client's opinion, the agency has not decided, and no opinion was given in this round.
create function public.brand_clips(p_org uuid, p_show text default 'all', p_campaign uuid default null)
returns table (
  clip_id uuid, status public.clip_status, platform public.platform_t, url text, handle text,
  campaign_id uuid, campaign_title_ar text, campaign_title_en text, client_can_review boolean,
  submitted_at timestamptz, waiting_since timestamptz, decided_at timestamptz, reason_code text,
  opinion public.review_decision, awaiting_opinion boolean
)
language sql stable security definer set search_path = '' as $$
  select k.id, k.status, k.platform, k.url, a.handle, c.id, c.title_ar, c.title_en, c.client_can_review,
         k.submitted_at, coalesce(k.resubmitted_at, k.submitted_at), k.decided_at, internal.clip_reason(k.id),
         o.opinion, w.awaiting
    from public.clips k
    join public.campaigns c on c.id = k.campaign_id
    join public.social_accounts a on a.id = k.social_account_id
   cross join lateral (select internal.clip_opinion(k.id, coalesce(k.resubmitted_at, k.submitted_at)) as opinion) o
   cross join lateral (select c.client_can_review and k.status in ('submitted', 'in_review') and o.opinion is null as awaiting) w
   where c.org_id = p_org and p_org = any (authz.brand_orgs())
     and ((p_show = 'awaiting' and w.awaiting)
          or (p_show <> 'awaiting' and k.status = any (internal.clip_show_statuses(p_show))))
     and (p_campaign is null or k.campaign_id = p_campaign)
   order by coalesce(k.resubmitted_at, k.submitted_at) desc, k.id
$$;

-- How many clips, by state, on the caller's side: 'agency' (any agency role), 'brand' (the
-- caller's active clients) or 'clipper' (the caller's own). Narrowed to one campaign and/or
-- one client when given. Null when the caller is not on that side.
-- { total, waiting, needs_changes, approved, rejected, awaiting_opinion } — the last one is
-- counted for the client's side only.
create function public.clip_counts(p_side text, p_campaign uuid default null, p_org uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when case p_side
                     when 'agency'  then authz.is_agency()
                     when 'brand'   then cardinality(authz.brand_orgs()) > 0 and (p_org is null or p_org = any (authz.brand_orgs()))
                     when 'clipper' then authz.clipper_id() is not null
                     else false
                   end then (
    select jsonb_build_object(
             'total', count(*),
             'waiting', count(*) filter (where k.status in ('submitted', 'in_review')),
             'needs_changes', count(*) filter (where k.status = 'needs_changes'),
             'approved', count(*) filter (where k.status = 'approved'),
             'rejected', count(*) filter (where k.status = 'rejected'),
             'awaiting_opinion', count(*) filter (
               where p_side = 'brand' and c.client_can_review and k.status in ('submitted', 'in_review')
                 and internal.clip_opinion(k.id, coalesce(k.resubmitted_at, k.submitted_at)) is null))
      from public.clips k
      join public.campaigns c on c.id = k.campaign_id
     where (p_campaign is null or k.campaign_id = p_campaign)
       and (p_org is null or c.org_id = p_org)
       and case p_side
             when 'agency'  then true
             when 'brand'   then c.org_id = any (authz.brand_orgs())
             when 'clipper' then k.clipper_id = authz.uid()
             else false
           end)
  end
$$;

-- ── 6. Who may call what ───────────────────────────────────────────────────
-- The whole list, restated: a migration that adds or replaces a function ends with it.
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
revoke all on all functions in schema authz    from public, anon;

grant execute on function
  authz.clipper_active_in_campaign(uuid), authz.clipper_file(uuid), authz.can_upload_asset(text)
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
  public.clip_counts(text, uuid, uuid)
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text),
  public.cmd_file_attest(text, text, text, bigint),
  public.cmd_file_release(text, text),
  public.upload_orphans(interval),
  public.cmd_run_due_campaigns(),
  public.cmd_run_due_clips()
to service_role;
