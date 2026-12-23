-- Clip Mode · 0030 · Speed on large data (TEST-PLAN §8). What each reader answers is unchanged.
-- Measured with `npm run db:bulk`: 10,000 clips, 100,000 readings, 240,000 ledger entries.
-- Three causes, and what is done about each:
--   1. "who is asking" worked out again for every row → worked out once, in a subquery;
--   2. a function called for every row of a list of which one page is shown → the long lists
--      take a page (`p_limit`, `p_offset`) and dress only its rows;
--   3. optional filters planned as if they were given → planned with their real values.

-- ── 1. The earning window, for one clip or for many ────────────────────────
-- The one place that says until when a clip's readings count (BR-4.5).
create view internal.clip_windows as
  select k.id as clip_id,
         k.submitted_at + make_interval(days => coalesce((v.terms ->> 'earning_window_days')::int, c.earning_window_days,
                                                         (select internal.setting_int('earning_window_days', 30)))) as ends_at
    from public.clips k
    join public.campaigns c on c.id = k.campaign_id
    left join public.campaign_terms_versions v on v.campaign_id = k.campaign_id and v.version = k.terms_version
                                              and v.terms ->> 'pricing_model' is not null;

create or replace function internal.clip_window_end(p_clip uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select w.ends_at from internal.clip_windows w where w.clip_id = p_clip
$$;

-- Whether a movement was reversed, and which movement funded a campaign, are asked often.
create index ledger_transactions_reverses on public.ledger_transactions (reverses_txn_id) where reverses_txn_id is not null;
create index ledger_transactions_funded on public.ledger_transactions (campaign_id) where kind = 'campaign_funded';

-- ── 2. Figures ────────────────────────────────────────────────────────────
create or replace function internal.views_figure(p_campaigns uuid[], p_clipper uuid default null, p_platform public.platform_t default null) returns jsonb
language plpgsql stable security definer set search_path = '' set plan_cache_mode = force_custom_plan as $$
begin
  return (
  select jsonb_build_object(
           'views', coalesce(sum(f.views), 0), 'clips', count(f.views),
           'source', case when count(distinct f.source) > 1 then 'mixed' else min(f.source::text) end,
           'oldest_at', min(f.captured_at), 'latest_at', max(f.captured_at))
    from public.clips k
   cross join lateral (
      select s.views, s.source, s.captured_at from public.view_snapshots s
       where s.clip_id = k.id and s.status = 'approved' and s.counted and s.views = k.approved_views
       order by s.captured_at desc, s.id limit 1) f
   where k.status in ('approved', 'suspended')
     and (p_campaigns is null or k.campaign_id = any (p_campaigns))
     and (p_clipper is null or k.clipper_id = p_clipper)
     and (p_platform is null or k.platform = p_platform));
end $$;

create or replace function public.clipper_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as materialized (select authz.clipper_id() as id)
  select jsonb_build_object(
           'pending', internal.ledger_balance_of('clipper_pending', null, null, me.id),
           'available', internal.ledger_balance_of('clipper_available', null, null, me.id),
           'withdrawing', internal.ledger_balance_of('clipper_withdrawing', null, null, me.id),
           'reserved', (select coalesce(sum(r.reserved), 0) from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.clipper_id = me.id),
           'reversed', (select coalesce(sum(r.reversed), 0) from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.clipper_id = me.id),
           -- Paid to the clipper since the first of this month, in the agency's own time.
           'paid_month', (select coalesce(sum(w.amount), 0) from public.withdrawals w where w.clipper_id = me.id and w.status = 'paid'
                             and w.paid_at >= date_trunc('month', now() at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh'),
           'is_simulated', internal.ledger_is_simulated(),
           'next_release_at', (select min(h.release_at) from public.reward_holds h where h.clipper_id = me.id and h.status = 'held' and h.release_at > now()),
           'views', internal.views_figure(null, me.id),
           'open_appeals', (select count(*) from public.appeals a where a.clipper_id = me.id and a.status = 'open'),
           'recent', coalesce((
             select jsonb_agg(jsonb_build_object('clip_id', k.id, 'status', k.status, 'platform', k.platform,
                      'campaign_title_ar', c.title_ar, 'campaign_title_en', c.title_en, 'submitted_at', k.submitted_at,
                      'figure', internal.clip_figure(k.id)) order by k.submitted_at, k.id)
               from (select * from public.clips x where x.clipper_id = me.id and x.status not in ('rejected', 'reversed')
                      order by x.submitted_at desc, x.id limit 10) k
               join public.campaigns c on c.id = k.campaign_id), '[]'::jsonb))
    from me
   where me.id is not null
$$;

create or replace function public.clip_counts(p_side text, p_campaign uuid default null, p_org uuid default null) returns jsonb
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
             when 'brand'   then c.org_id = any (array(select unnest(authz.brand_orgs())))
             when 'clipper' then k.clipper_id = (select authz.uid())
             else false
           end)
  end
$$;

-- ── 3. Lists that take a page ─────────────────────────────────────────────
drop function public.view_readings_queue(text, uuid);
create function public.view_readings_queue(p_show text default 'waiting', p_campaign uuid default null, p_limit int default null, p_offset int default 0)
returns table (
  snapshot_id uuid, clip_id uuid, status public.snapshot_status, counted boolean, views bigint,
  source public.snapshot_source, captured_at timestamptz, recorded_at timestamptz, recorded_by_name text, recorded_by_me boolean,
  proof_file_id uuid, proof_mime text, proof_size bigint, decided_at timestamptz, decided_by_name text, note text,
  platform public.platform_t, url text, handle text, clipper_name text, clip_status public.clip_status,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text,
  approved_views bigint, window_ends_at timestamptz, in_window boolean, can_decide boolean
)
language sql stable security definer set search_path = '' as $$
  select s.id, k.id, s.status, s.counted, s.views, s.source, s.captured_at, s.created_at, w.full_name,
         coalesce(s.recorded_by = authz.uid(), false), f.id, f.mime, f.size_bytes, s.approved_at, d.full_name, s.note,
         k.platform, k.url, a.handle, p.display_name, k.status, c.id, c.code, c.title_ar, c.title_en,
         k.approved_views, e.ends_at, s.captured_at <= e.ends_at,
         s.status = 'recorded' and authz.has_agency_role('reviewer')
           and (s.recorded_by is distinct from authz.uid() or not internal.dual_control_on())
    from (select x.* from public.view_snapshots x
           where authz.has_agency_role('reviewer', 'campaign_manager')
             and case p_show when 'waiting' then x.status = 'recorded' when 'approved' then x.status = 'approved'
                             when 'rejected' then x.status = 'rejected' when 'all' then true else false end
             and (p_campaign is null or x.clip_id in (select y.id from public.clips y where y.campaign_id = p_campaign))
           order by case when p_show = 'waiting' then x.created_at end, x.approved_at desc nulls first, x.id
           limit p_limit offset p_offset) s
    join public.clips k on k.id = s.clip_id
    join internal.clip_windows e on e.clip_id = k.id
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = k.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join public.files f on f.id = s.evidence_file_id
    left join public.profiles w on w.id = s.recorded_by
    left join public.profiles d on d.id = s.approved_by
   order by case when p_show = 'waiting' then s.created_at end, s.approved_at desc nulls first, s.id
$$;

drop function public.clips_due_reading(uuid);
create function public.clips_due_reading(p_campaign uuid default null, p_limit int default null, p_offset int default 0)
returns table (
  clip_id uuid, status public.clip_status, platform public.platform_t, url text, handle text, clipper_name text,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text, submitted_at timestamptz,
  window_ends_at timestamptz, approved_views bigint, approved_reading_at timestamptz, last_recorded_at timestamptz, waiting_readings int
)
language sql stable security definer set search_path = '' as $$
  select k.id, k.status, k.platform, k.url, a.handle, p.display_name, c.id, c.code, c.title_ar, c.title_en, k.submitted_at,
         x.ends_at, k.approved_views, k.last_snapshot_at, x.last_at, x.waiting
    from (select y.id, w.ends_at, r.last_at, coalesce(r.waiting, 0) as waiting
            from public.clips y
            join public.campaigns z on z.id = y.campaign_id and z.settled_at is null
            join internal.clip_windows w on w.clip_id = y.id and w.ends_at > now()
            left join (select s.clip_id, max(s.created_at) as last_at, (count(*) filter (where s.status = 'recorded'))::int as waiting
                         from public.view_snapshots s group by s.clip_id) r on r.clip_id = y.id
           where authz.has_agency_role('reviewer', 'campaign_manager')
             and y.status not in ('rejected', 'reversed')
             and (p_campaign is null or y.campaign_id = p_campaign)
           order by r.last_at nulls first, y.submitted_at, y.id
           limit p_limit offset p_offset) x
    join public.clips k on k.id = x.id
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = k.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
   order by x.last_at nulls first, k.submitted_at, k.id
$$;

create or replace function public.view_reading_counts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when authz.has_agency_role('reviewer', 'campaign_manager') then jsonb_build_object(
    'waiting', (select count(*) from public.view_snapshots s where s.status = 'recorded'),
    'due', (select count(*) from public.clips k join public.campaigns c on c.id = k.campaign_id and c.settled_at is null
              join internal.clip_windows w on w.clip_id = k.id and w.ends_at > now()
             where k.status not in ('rejected', 'reversed'))) end
$$;

drop function public.reward_holds_list(text, uuid);
create function public.reward_holds_list(p_show text default 'held', p_campaign uuid default null, p_limit int default null, p_offset int default 0)
returns table (
  hold_id uuid, clip_id uuid, platform public.platform_t, url text, handle text, clipper_name text,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text,
  amount bigint, status text, release_at timestamptz, released_at timestamptz, created_at timestamptz, blocked text,
  views bigint, source public.snapshot_source, captured_at timestamptz, is_simulated boolean
)
language sql stable security definer set search_path = '' as $$
  select h.id, k.id, k.platform, k.url, a.handle, p.display_name, c.id, c.code, c.title_ar, c.title_en,
         h.amount, h.status, h.release_at, h.released_at, h.created_at,
         case when h.status = 'held' then internal.hold_block(k.id, h.clipper_id) end,
         s.views, s.source, s.captured_at, h.is_simulated
    from (select x.* from public.reward_holds x
           where authz.has_agency_role('finance', 'campaign_manager')
             and case p_show when 'held' then x.status = 'held' when 'due' then x.status = 'held' and x.release_at <= now()
                             when 'released' then x.status = 'released' when 'reversed' then x.status = 'reversed'
                             when 'all' then true else false end
             and (p_campaign is null or x.campaign_id = p_campaign)
           order by case when p_show in ('held', 'due') then x.release_at end, x.created_at desc, x.id
           limit p_limit offset p_offset) h
    join public.clips k on k.id = h.clip_id
    join public.campaigns c on c.id = h.campaign_id
    join public.clipper_profiles p on p.user_id = h.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join public.view_snapshots s on s.id = h.snapshot_id
   order by case when p_show in ('held', 'due') then h.release_at end, h.created_at desc, h.id
$$;

drop function public.clip_review_queue(text, uuid, public.platform_t);
-- What still needs somebody comes longest waiting first; what is decided, latest decision
-- first; everything, newest first. (The application used to put them in this order.)
create function public.clip_review_queue(
  p_show     text default 'waiting',
  p_campaign uuid default null,
  p_platform public.platform_t default null,
  p_limit    int default null,
  p_offset   int default 0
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
    from (select x.* from public.clips x
           where authz.has_agency_role('reviewer', 'campaign_manager')
             and x.status = any (internal.clip_show_statuses(p_show))
             and (p_campaign is null or x.campaign_id = p_campaign)
             and (p_platform is null or x.platform = p_platform)
           order by case when p_show in ('waiting', 'needs_changes') then coalesce(x.resubmitted_at, x.submitted_at) end,
            case p_show when 'all' then x.submitted_at else x.decided_at end desc nulls first, x.id
           limit p_limit offset p_offset) k
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = k.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join public.profiles s on s.id = k.review_started_by
   order by case when p_show in ('waiting', 'needs_changes') then coalesce(k.resubmitted_at, k.submitted_at) end,
            case p_show when 'all' then k.submitted_at else k.decided_at end desc nulls first, k.id
$$;

-- ── 4. The audit log, and the platforms ───────────────────────────────────
create or replace function public.audit_entries(
  p_group text default null, p_actor uuid default null, p_entity uuid default null,
  p_from timestamptz default null, p_to timestamptz default null, p_before bigint default null
) returns table (
  id bigint, at timestamptz, actor_id uuid, actor_name text, actor_role text, action text,
  entity text, entity_id uuid, before jsonb, after jsonb, ip text
)
language plpgsql stable security definer set search_path = '' set plan_cache_mode = force_custom_plan as $$
#variable_conflict use_column
begin
  return query
  select a.id, a.at, a.actor_id, p.full_name, a.actor_role, a.action, a.entity, a.entity_id, a.before, a.after, host(a.ip)
    from public.audit_log a left join public.profiles p on p.id = a.actor_id
   where (select authz.is_owner())
     and (p_group is null or split_part(a.action, '.', 1) = p_group)
     and (p_actor is null or a.actor_id = p_actor)
     and (p_entity is null or a.entity_id = p_entity)
     and (p_from is null or a.at >= p_from) and (p_to is null or a.at < p_to)
     and (p_before is null or a.id < p_before)
   order by a.id desc
   limit 51;
end $$;

create or replace function public.platform_sync_status()
returns table (platform public.platform_t, automatic boolean, clips int, failing int, last_ok_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.platform, internal.platform_sync_on(p.platform), count(k.id)::int,
         (count(*) filter (where r.attempts > 0))::int, max(r.last_ok_at)
    from unnest(enum_range(null::public.platform_t)) p (platform)
    left join (public.clips k join public.campaigns c on c.id = k.campaign_id and c.settled_at is null
                              join internal.clip_windows w on w.clip_id = k.id and w.ends_at > now())
      on k.platform = p.platform and k.status not in ('rejected', 'reversed')
    left join public.platform_reads r on r.clip_id = k.id
   where authz.has_agency_role('reviewer', 'campaign_manager')
   group by p.platform order by p.platform
$$;

create or replace function public.cmd_platform_reads_claim(p_platform public.platform_t, p_limit int)
returns table (clip_id uuid, video_id text, handle text)
language plpgsql security definer set search_path = '' as $$
begin
  if p_platform is null or not internal.platform_sync_on(p_platform) then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('platform_reads:' || p_platform::text, 0));
  return query
  with due as (
    select k.id, k.platform_video_id, a.handle
      from public.clips k
      join public.campaigns c on c.id = k.campaign_id
      join public.social_accounts a on a.id = k.social_account_id
      join internal.clip_windows w on w.clip_id = k.id and w.ends_at > now()
      left join public.platform_reads r on r.clip_id = k.id
     where k.platform = p_platform and not k.is_demo
       and k.status not in ('rejected', 'reversed', 'suspended') and c.settled_at is null
       and coalesce(r.next_at, k.submitted_at) <= now()
     order by coalesce(r.next_at, k.submitted_at), k.id
     limit least(greatest(coalesce(p_limit, 1), 1), 50)),
  taken as (
    insert into public.platform_reads as r (clip_id, next_at) select d.id, now() + interval '15 minutes' from due d
    on conflict on constraint platform_reads_pkey do update set next_at = excluded.next_at, updated_at = now())
  select d.id, d.platform_video_id, d.handle from due d;
end $$;

-- ── 5. Who may call what ───────────────────────────────────────────────────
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
  public.platform_sync_status()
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
  public.cmd_platform_read_done(uuid, bigint, boolean, text)
to service_role;

