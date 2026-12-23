-- Clip Mode · 0023 · What a clipper and a client read of their own results, and appeals
-- (BUSINESS-RULES §4, §5, §7.5 to 7.8, §8.4). No amount is worked out here: every figure is
-- the ledger's or the engine's (0021), and every view count goes out with where it came from
-- and when it was read (D8).
--
--   1. figures of views, with their source;
--   2. readers for the clipper; 3. for the client;
--   4. appeals: what is kept, the commands, the readers;
--   5. who may call what.
--
-- What no reader of this file gives a clipper or a client: who entered or approved a reading,
-- its proof, a flag, or that a reward waits because of one.

-- ── 1. Views, with their source ────────────────────────────────────────────

-- The reading a clip's approved views come from. Null while it has none.
create function internal.clip_figure(p_clip uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('views', s.views, 'source', s.source, 'captured_at', s.captured_at)
    from public.clips k
    join public.view_snapshots s on s.clip_id = k.id and s.status = 'approved' and s.counted and s.views = k.approved_views
   where k.id = p_clip
   order by s.captured_at desc, s.id
   limit 1
$$;

-- Many clips together: their sum, the kind of source they share (or 'mixed'), and the oldest
-- and the latest of the readings behind it. Clips whose reward was reversed do not count.
create function internal.views_figure(p_campaigns uuid[], p_clipper uuid default null, p_platform public.platform_t default null) returns jsonb
language sql stable security definer set search_path = '' as $$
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
     and (p_platform is null or k.platform = p_platform)
$$;

-- The figures of the clips a list shows, for the side that asks. Money only to the clipper.
create function public.clip_figures(p_side text, p_clips uuid[])
returns table (clip_id uuid, figure jsonb, earned bigint, is_simulated boolean)
language sql stable security definer set search_path = '' as $$
  select k.id, internal.clip_figure(k.id),
         case when p_side = 'clipper' then coalesce(r.accrued - r.reversed, 0) end, internal.ledger_is_simulated()
    from public.clips k
    join public.campaigns c on c.id = k.campaign_id
    left join public.reward_accruals r on r.clip_id = k.id
   where k.id = any (p_clips[1:200])
     and case p_side when 'clipper' then k.clipper_id = authz.uid()
                     when 'brand' then c.org_id = any (authz.brand_orgs())
                     else false end
$$;

-- ── 2. The clipper ─────────────────────────────────────────────────────────

create function public.clipper_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'pending', internal.ledger_balance_of('clipper_pending', null, null, me.id),
           'available', internal.ledger_balance_of('clipper_available', null, null, me.id),
           'withdrawing', internal.ledger_balance_of('clipper_withdrawing', null, null, me.id),
           'reserved', (select coalesce(sum(r.reserved), 0) from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.clipper_id = me.id),
           'reversed', (select coalesce(sum(r.reversed), 0) from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.clipper_id = me.id),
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
    from (select authz.clipper_id() as id) me
   where me.id is not null
$$;

-- The clipper's own rewards, one row for each accrual. Of a reward whose time has come and
-- that still waits, no reason is given: the reasons are the agency's (0022).
create function public.clipper_rewards(p_show text default 'all')
returns table (
  hold_id uuid, clip_id uuid, clip_status public.clip_status, platform public.platform_t, campaign_id uuid, campaign_title_ar text, campaign_title_en text,
  amount bigint, status text, release_at timestamptz, released_at timestamptz, created_at timestamptz,
  views bigint, source public.snapshot_source, captured_at timestamptz, is_simulated boolean
)
language sql stable security definer set search_path = '' as $$
  select h.id, k.id, k.status, k.platform, c.id, c.title_ar, c.title_en, h.amount, h.status, h.release_at, h.released_at, h.created_at,
         s.views, s.source, s.captured_at, h.is_simulated
    from public.reward_holds h
    join public.clips k on k.id = h.clip_id
    join public.campaigns c on c.id = h.campaign_id
    left join public.view_snapshots s on s.id = h.snapshot_id
   where h.clipper_id = authz.uid()
     and (p_show = 'all' or (p_show in ('held', 'released', 'reversed') and h.status = p_show))
   order by h.created_at desc, h.id
$$;

-- ── 3. The client ──────────────────────────────────────────────────────────

-- What the client's campaigns, or one of them, came to. Every active member reads it, as they
-- read the campaigns themselves; nothing names a clipper beyond the public account.
create function public.brand_performance(p_org uuid, p_campaign uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ids uuid[];
  v_figure jsonb;
  v_spent bigint;
begin
  if p_org is null or not coalesce(p_org = any (authz.brand_orgs()), false) then
    return null;
  end if;
  -- A campaign has its row of figures from the moment it is activated.
  select coalesce(array_agg(c.id), '{}') into v_ids
    from public.campaigns c join public.campaign_stats s on s.campaign_id = c.id
   where c.org_id = p_org and (p_campaign is null or c.id = p_campaign);
  if p_campaign is not null and cardinality(v_ids) = 0 then
    return null;
  end if;
  v_figure := internal.views_figure(v_ids);
  select coalesce(sum(r.accrued - r.reversed), 0) into v_spent
    from public.reward_accruals r join public.clips k on k.id = r.clip_id where k.campaign_id = any (v_ids);
  return jsonb_build_object(
    'campaigns', cardinality(v_ids),
    'views', v_figure,
    'budget', (select coalesce(sum(c.rewards_budget), 0) from public.campaigns c where c.id = any (v_ids)),
    'spent', v_spent,
    'reserved', (select coalesce(sum(internal.ledger_balance_of('campaign_reserved', null, x)), 0) from unnest(v_ids) x),
    'remaining', (select coalesce(sum(internal.ledger_balance_of('campaign_budget', null, x)), 0) from unnest(v_ids) x),
    'cost_per_1000', internal.effective_cpm(v_spent, (v_figure ->> 'views')::bigint),
    'is_simulated', internal.ledger_is_simulated(),
    'platforms', coalesce((
      select jsonb_agg(jsonb_build_object('platform', p.platform, 'figure', internal.views_figure(v_ids, null, p.platform)) order by p.platform)
        from (select distinct k.platform from public.clips k where k.campaign_id = any (v_ids) and k.status in ('approved', 'suspended')) p), '[]'::jsonb),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('clip_id', t.id, 'platform', t.platform, 'url', t.url, 'handle', t.handle,
               'campaign_title_ar', t.title_ar, 'campaign_title_en', t.title_en, 'figure', internal.clip_figure(t.id)) order by t.approved_views desc, t.id)
        from (select k.id, k.platform, k.url, k.approved_views, a.handle, c.title_ar, c.title_en
                from public.clips k join public.campaigns c on c.id = k.campaign_id join public.social_accounts a on a.id = k.social_account_id
               where k.campaign_id = any (v_ids) and k.status in ('approved', 'suspended') and k.approved_views > 0
               order by k.approved_views desc, k.id limit 10) t), '[]'::jsonb));
end $$;

-- ── 4. Appeals (BR-7.5 to 7.8) ─────────────────────────────────────────────

-- An appeal is against one decision, and one decision is appealed once.
alter table public.appeals add column review_id uuid references public.clip_reviews (id) on delete restrict;
-- What an accepted appeal came to and the campaign could not pay (BR-7.7). The agency owes it.
alter table public.appeals add column owed bigint not null default 0 check (owed >= 0);
-- A clipper reads their own appeals, and never who decided one or what the agency noted as owed.
revoke select on public.appeals from authenticated;
grant select (id, clip_id, clipper_id, body, status, decided_at, decision_note, created_at) on public.appeals to authenticated;
create unique index appeals_one_per_decision on public.appeals (review_id) where review_id is not null and status <> 'withdrawn';

-- The decision a clip's rejection or reversal stands on. A reversal writes one too (0022).
create function internal.clip_last_rejection(p_clip uuid) returns public.clip_reviews
language sql stable security definer set search_path = '' as $$
  select r.* from public.clip_reviews r
   where r.clip_id = p_clip and r.reviewer_side = 'agency' and r.decision = 'reject'
   order by r.at desc, r.id desc limit 1
$$;

create function internal.appeal_until(p_at timestamptz) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select p_at + make_interval(days => internal.setting_int('appeal_window_days', 7))
$$;

-- BR-7.6: whoever took the decision does not judge the appeal against it. For a reversal that
-- is the person who reversed and the one who confirmed the flag. The setting of BR-1.2 does
-- not lift this.
create function internal.appeal_decided_before(p_clip uuid, p_review uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.clip_reviews r where r.id = p_review and r.reviewer_id = p_user)
      or exists (select 1 from public.reward_reversals v join public.fraud_flags f on f.id = v.flag_id
                  where v.clip_id = p_clip and (v.reversed_by = p_user or f.resolved_by = p_user)
                    and (select k.status from public.clips k where k.id = p_clip) = 'reversed')
$$;

-- Anybody who submitted the clip may appeal, on hold or not (BR-8.4).
create function public.cmd_appeal_open(p_clip uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_clip public.clips;
  v_review public.clip_reviews;
  v_body text;
  v_id uuid;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_clip from public.clips k where k.id = p_clip and k.clipper_id = v_uid for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  -- Taken so that a settlement under way is waited for: it looks for open appeals (BR-7.8).
  perform 1 from public.campaigns c where c.id = v_clip.campaign_id for no key update;
  if v_clip.status not in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE');
  end if;
  v_body := internal.clean_text(p_body, 2000);
  if v_body is null or length(v_body) < 10 then
    perform internal.fail('VALIDATION_FAILED', 'body');
  end if;
  v_review := internal.clip_last_rejection(p_clip);
  if v_review.id is null or internal.appeal_until(v_review.at) <= now() then
    perform internal.fail('APPEAL_WINDOW_CLOSED');
  end if;
  if exists (select 1 from public.appeals a where a.clip_id = p_clip and (a.status = 'open' or (a.review_id = v_review.id and a.status <> 'withdrawn'))) then
    perform internal.fail('APPEAL_EXISTS');
  end if;
  insert into public.appeals (clip_id, clipper_id, body, review_id, created_at)
  values (p_clip, v_uid, v_body, v_review.id, clock_timestamp()) returning id into v_id;
  perform internal.audit_write('appeal.opened', 'appeals', v_id, null, jsonb_build_object('clip_id', p_clip, 'against', v_clip.status));
  perform internal.notify_agency(array['campaign_manager']::public.member_role[], 'appeal.opened',
    'اعتراض جديد على قرار مقطع', 'A new appeal against a clip decision', '/admin/appeals');
  return v_id;
end $$;

create function public.cmd_appeal_withdraw(p_appeal uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.appeals;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  perform 1 from public.clips k where k.id = (select a.clip_id from public.appeals a where a.id = p_appeal and a.clipper_id = authz.uid()) for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  select * into v_row from public.appeals a where a.id = p_appeal for update;
  if v_row.status = 'withdrawn' then
    return;
  elsif v_row.status <> 'open' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.appeals set status = 'withdrawn' where id = p_appeal;
  perform internal.audit_write('appeal.withdrawn', 'appeals', p_appeal, null, jsonb_build_object('clip_id', v_row.clip_id));
end $$;

-- BR-7.6, 7.7. An accepted appeal makes the clip accepted, and the engine pays what the budget
-- still holds. What it cannot pay is written down as owed; paying it is the owner's (Module 9).
create function public.cmd_appeal_decide(p_appeal uuid, p_outcome text, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.appeals;
  v_clip public.clips;
  v_settled timestamptz;
  v_note text;
  v_terms jsonb;
  v_target bigint;
  v_owed bigint := 0;
begin
  perform internal.require_agency_role('campaign_manager');
  select k.* into v_clip from public.clips k where k.id = (select a.clip_id from public.appeals a where a.id = p_appeal) for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  select c.settled_at into v_settled from public.campaigns c where c.id = v_clip.campaign_id for no key update;
  select * into v_row from public.appeals a where a.id = p_appeal for update;
  if p_outcome is null or p_outcome not in ('upheld', 'overturned') then
    perform internal.fail('VALIDATION_FAILED', 'outcome');
  end if;
  if v_row.status <> 'open' or v_clip.status not in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE');
  end if;
  v_note := internal.required_note(p_note);
  if internal.appeal_decided_before(v_clip.id, v_row.review_id, authz.uid()) then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;

  if p_outcome = 'overturned' then
    insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, note, at)
    values (v_clip.id, authz.uid(), 'agency', 'approve', v_note, clock_timestamp());
    perform internal.clip_transition(v_clip.id, 'approved');
    if v_settled is null then
      select r.uncovered into v_owed from public.reward_accruals r where r.clip_id = v_clip.id;
    else
      -- The engine moves nothing on a settled campaign: what the clip came to is worked out here
      -- by the same formula, less what the clipper already kept.
      v_terms := internal.reward_terms(v_clip.campaign_id, v_clip.terms_version);
      if v_terms is not null then
        v_target := internal.reward_target(v_terms, v_clip.approved_views, true,
          coalesce(internal.setting_json('min_views_mode') #>> '{}', 'threshold'),
          internal.reward_room(v_clip.campaign_id, v_clip.clipper_id, v_clip.id, (v_terms ->> 'clipper_cap')::bigint));
        v_owed := greatest(v_target - coalesce((select r.accrued - r.reversed from public.reward_accruals r where r.clip_id = v_clip.id), 0), 0);
      end if;
    end if;
  end if;
  update public.appeals
     set status = p_outcome::public.appeal_status, decided_by = authz.uid(), decided_at = clock_timestamp(), decision_note = v_note, owed = coalesce(v_owed, 0)
   where id = p_appeal;
  perform internal.audit_write('appeal.' || p_outcome, 'appeals', p_appeal, jsonb_build_object('clip_status', v_clip.status),
    jsonb_build_object('clip_id', v_clip.id, 'note', v_note, 'owed', coalesce(v_owed, 0)));
  if coalesce(v_owed, 0) > 0 then
    perform internal.notify_agency(array[]::public.member_role[], 'appeal.owed',
      'اعتراض مقبول لم تغطِّ الحملة مكافأته كاملة', 'An accepted appeal''s reward is not fully covered', '/admin/appeals?show=decided');
  end if;
  if p_outcome = 'overturned' then
    perform internal.notify(v_clip.clipper_id, 'appeal.overturned', 'قُبل اعتراضك وصار مقطعك مقبولاً', 'Your appeal was accepted and your clip is accepted', '/clipper/clips/' || v_clip.id::text);
  else
    perform internal.notify(v_clip.clipper_id, 'appeal.upheld', 'بُتّ في اعتراضك وبقي القرار كما هو', 'Your appeal was decided and the decision stands', '/clipper/clips/' || v_clip.id::text);
  end if;
  return jsonb_build_object('appeal_id', p_appeal, 'clip_id', v_clip.id, 'status', p_outcome, 'owed', coalesce(v_owed, 0));
end $$;

-- One clip's results for the clipper who submitted it: views as they were approved, the money,
-- and the appeal. Null for everybody else.
create function public.clipper_clip_results(p_clip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_acc public.reward_accruals;
  v_review public.clip_reviews;
  v_settled timestamptz;
  v_end timestamptz;
begin
  select * into v_clip from public.clips k where k.id = p_clip and k.clipper_id = authz.uid();
  if not found then
    return null;
  end if;
  select * into v_acc from public.reward_accruals r where r.clip_id = p_clip;
  select c.settled_at into v_settled from public.campaigns c where c.id = v_clip.campaign_id;
  v_end := internal.clip_window_end(p_clip);
  if v_clip.status in ('rejected', 'reversed') then
    v_review := internal.clip_last_rejection(p_clip);
  end if;
  return jsonb_build_object(
    'figure', internal.clip_figure(p_clip),
    'window_ends_at', v_end,
    'window_open', v_clip.status not in ('rejected', 'reversed') and v_settled is null and v_end > now(),
    'readings', coalesce((
      select jsonb_agg(jsonb_build_object('snapshot_id', s.id, 'views', s.views, 'source', s.source, 'captured_at', s.captured_at, 'counted', coalesce(s.counted, false))
                       order by s.captured_at desc, s.id)
        from public.view_snapshots s where s.clip_id = p_clip and s.status = 'approved'), '[]'::jsonb),
    'reward', jsonb_build_object(
      'reserved', coalesce(v_acc.reserved, 0), 'held', coalesce(v_acc.accrued - v_acc.released - v_acc.reversed, 0),
      'released', coalesce(v_acc.released, 0), 'reversed', coalesce(v_acc.reversed, 0), 'uncovered', coalesce(v_acc.uncovered, 0),
      'is_simulated', internal.ledger_is_simulated()),
    'can_appeal', v_review.id is not null and internal.appeal_until(v_review.at) > now()
      and not exists (select 1 from public.appeals a where a.clip_id = p_clip and (a.status = 'open' or (a.review_id = v_review.id and a.status <> 'withdrawn'))),
    'appeal_until', case when v_review.id is not null then internal.appeal_until(v_review.at) end,
    'appeals', coalesce((
      select jsonb_agg(jsonb_build_object('appeal_id', a.id, 'body', a.body, 'status', a.status, 'created_at', a.created_at,
               'decided_at', a.decided_at, 'decision_note', a.decision_note) order by a.created_at desc, a.id)
        from public.appeals a where a.clip_id = p_clip), '[]'::jsonb));
end $$;

-- For the people who judge them, and for reviewers and community who read what became of theirs.
create function public.appeals_queue(p_show text default 'open')
returns table (
  appeal_id uuid, status public.appeal_status, body text, created_at timestamptz,
  clip_id uuid, clip_status public.clip_status, platform public.platform_t, url text, handle text, clipper_name text,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text, campaign_settled boolean,
  against text, reason_code text, reason_label_ar text, reason_label_en text, decision_note_original text, decided_at_original timestamptz, decided_by_original text,
  can_decide boolean, own_decision boolean, decided_at timestamptz, decided_by_name text, decision_note text, owed bigint, is_simulated boolean
)
language sql stable security definer set search_path = '' as $$
  select a.id, a.status, a.body, a.created_at, k.id, k.status, k.platform, k.url, s.handle, p.display_name,
         c.id, c.code, c.title_ar, c.title_en, c.settled_at is not null,
         case when exists (select 1 from public.reward_reversals v where v.clip_id = k.id and v.reversed_by = r.reviewer_id and v.note = r.note) then 'reversed' else 'rejected' end,
         r.reason_code, x.label_ar, x.label_en, r.note, r.at, w.full_name,
         a.status = 'open' and authz.has_agency_role('campaign_manager') and not o.own, o.own,
         a.decided_at, d.full_name, a.decision_note, a.owed, internal.ledger_is_simulated()
    from public.appeals a
    join public.clips k on k.id = a.clip_id
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = a.clipper_id
    join public.social_accounts s on s.id = k.social_account_id
    left join public.clip_reviews r on r.id = a.review_id
    left join public.rejection_reasons x on x.code = r.reason_code
    left join public.profiles w on w.id = r.reviewer_id
    left join public.profiles d on d.id = a.decided_by
   cross join lateral (select internal.appeal_decided_before(k.id, a.review_id, authz.uid()) as own) o
   where authz.has_agency_role('campaign_manager', 'reviewer', 'community')
     and case p_show when 'open' then a.status = 'open' when 'decided' then a.status in ('upheld', 'overturned')
                     when 'withdrawn' then a.status = 'withdrawn' when 'all' then true else false end
   order by case when p_show = 'open' then a.created_at end, a.created_at desc, a.id
$$;

-- ── 5. Who may call what ───────────────────────────────────────────────────
-- The whole list, restated: a migration that adds or replaces a function ends with it.
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
revoke all on all functions in schema authz    from public, anon;

grant execute on function
  authz.clipper_active_in_campaign(uuid), authz.clipper_file(uuid), authz.can_upload_asset(text), authz.can_upload_proof(text)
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
  public.appeals_queue(text)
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
  public.cmd_run_due_rewards()
to service_role;

