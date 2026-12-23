-- Clip Mode · 0029 · Readings of views taken from a platform's own interface (BR-4.1, BR-4.3).
-- Nothing is connected: every platform is off until the agency has a developer account there,
-- the owner approves, and the switch below is turned by hand (operations guide). Entering a
-- reading by hand works for every clip, always: a platform that fails changes nothing about it.

insert into public.settings (key, value) values ('platform_sync', '{"youtube": false, "every_hours": 24}') on conflict (key) do nothing;

create function internal.platform_sync_on(p_platform public.platform_t) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(internal.setting_json('platform_sync') -> p_platform::text = 'true'::jsonb, false)
$$;

-- When a clip is next read from its platform, and how the last attempts went. Closed.
create table public.platform_reads (
  clip_id    uuid primary key references public.clips (id) on delete cascade,
  next_at    timestamptz not null default now(),
  attempts   int not null default 0,          -- failures since the last figure
  last_ok_at timestamptz,
  last_error text check (last_error in ('not_found', 'no_figure', 'unavailable')),
  updated_at timestamptz not null default now()
);
alter table public.platform_reads enable row level security;
create index platform_reads_next on public.platform_reads (next_at);

-- The clips whose views still count and whose turn it is, taken for fifteen minutes so that
-- two servers never read the same one.
create function public.cmd_platform_reads_claim(p_platform public.platform_t, p_limit int)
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
      left join public.platform_reads r on r.clip_id = k.id
     where k.platform = p_platform and not k.is_demo
       and k.status not in ('rejected', 'reversed', 'suspended') and c.settled_at is null
       and internal.clip_window_end(k.id) > now() and coalesce(r.next_at, k.submitted_at) <= now()
     order by coalesce(r.next_at, k.submitted_at), k.id
     limit least(greatest(coalesce(p_limit, 1), 1), 50)),
  taken as (
    insert into public.platform_reads as r (clip_id, next_at) select d.id, now() + interval '15 minutes' from due d
    on conflict on constraint platform_reads_pkey do update set next_at = excluded.next_at, updated_at = now())
  select d.id, d.platform_video_id, d.handle from due d;
end $$;

-- What the platform answered for one clip: its figure, and whether the video belongs to the
-- account the clipper named (null = the platform did not say), or the problem. Answers
-- `approved`, `waiting` (a reviewer decides), `failed` or `off`.
create function public.cmd_platform_read_done(p_clip uuid, p_views bigint, p_owner_ok boolean, p_problem text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_settled timestamptz;
  v_id uuid;
  v_problem text := p_problem;
  v_counted boolean;
  v_was text;
  v_hours int := greatest(1, coalesce((internal.setting_json('platform_sync') ->> 'every_hours')::int, 24));
begin
  select * into v_clip from public.clips k where k.id = p_clip for update;
  if not found or not internal.platform_sync_on(v_clip.platform) then
    return 'off';
  end if;
  select c.settled_at into v_settled from public.campaigns c where c.id = v_clip.campaign_id for no key update;
  if v_problem is null and (p_views is null or p_views < 0 or p_views > 1000000000000) then
    v_problem := 'no_figure';
  end if;
  if v_problem is not null then
    if v_problem not in ('not_found', 'no_figure') then
      v_problem := 'unavailable';
    end if;
    select r.last_error into v_was from public.platform_reads r where r.clip_id = p_clip;
    -- Tried again after 1, 2, 4 … hours, at most a day. The clip stays on the list of those read by hand.
    insert into public.platform_reads as r (clip_id, next_at, attempts, last_error) values (p_clip, now() + interval '1 hour', 1, v_problem)
    on conflict on constraint platform_reads_pkey do update set attempts = r.attempts + 1, last_error = v_problem, updated_at = now(),
      next_at = now() + make_interval(hours => least(24, power(2, least(r.attempts, 5))::int));
    -- Asked once each time it disappears, not again at every attempt after somebody cleared it.
    if v_problem = 'not_found' and v_was is distinct from 'not_found' and v_clip.status not in ('rejected', 'reversed') then
      perform internal.fraud_flag_open(p_clip, 'clip_removed', 'low', jsonb_build_object('source', 'platform'), null);
    end if;
    return 'failed';
  end if;

  insert into public.platform_reads as r (clip_id, next_at, last_ok_at) values (p_clip, now() + make_interval(hours => v_hours), now())
  on conflict on constraint platform_reads_pkey do update set attempts = 0, last_error = null, last_ok_at = now(), updated_at = now(), next_at = excluded.next_at;
  if v_clip.status in ('rejected', 'reversed') then
    return 'off';
  end if;
  insert into public.view_snapshots (clip_id, views, source, captured_at, created_at)
  values (p_clip, p_views, 'api', now(), clock_timestamp()) returning id into v_id;
  perform internal.audit_write('reading.recorded', 'view_snapshots', v_id, null, jsonb_build_object('clip_id', p_clip, 'views', p_views, 'source', 'api'));
  -- What a person has looked at and cleared is not asked again at every reading: the account
  -- once for each clip, a drop only when the figure is lower than the one that was cleared.
  if p_owner_ok = false and not exists (select 1 from public.fraud_flags f where f.clip_id = p_clip and f.signal = 'wrong_account') then
    perform internal.fraud_flag_open(p_clip, 'wrong_account', 'medium', jsonb_build_object('source', 'platform'), null);
  end if;
  if p_views >= v_clip.approved_views
     or not exists (select 1 from public.fraud_flags f where f.clip_id = p_clip and f.signal = 'views_dropped' and f.status = 'cleared'
                       and jsonb_typeof(f.details -> 'views') = 'number' and (f.details ->> 'views')::numeric <= p_views) then
    perform internal.reading_signals(p_clip, v_id, v_clip.approved_views, p_views);
  end if;
  -- BR-4.3: approved without a person, unless something about the clip waits for one.
  v_counted := v_settled is null and now() <= internal.clip_window_end(p_clip);
  if v_clip.status = 'suspended'
     or exists (select 1 from public.fraud_flags f where f.clip_id = p_clip and f.status = 'open')
     or v_counted and internal.reward_terms(v_clip.campaign_id, v_clip.terms_version) is null then
    return 'waiting';
  end if;
  update public.view_snapshots set status = 'approved', approved_at = clock_timestamp(), counted = v_counted where id = v_id;
  if v_counted and p_views > v_clip.approved_views then
    update public.clips set approved_views = p_views, last_snapshot_at = now() where id = p_clip;
    perform internal.reward_recompute(p_clip, v_id);
  end if;
  perform internal.audit_write('reading.approved', 'view_snapshots', v_id, jsonb_build_object('approved_views', v_clip.approved_views),
    jsonb_build_object('clip_id', p_clip, 'views', p_views, 'counted', v_counted, 'source', 'api'));
  return 'approved';
end $$;

-- The same as before, with one more reason: the video is another account's.
create or replace function public.cmd_fraud_flag_raise(p_clip uuid, p_signal text, p_severity public.flag_severity, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clip_status;
  v_note text;
  v_open uuid;
begin
  perform internal.require_agency_role('campaign_manager', 'reviewer', 'finance', 'community');
  select k.status into v_status from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_signal is null or p_signal not in ('views_dropped', 'views_jump', 'engagement_ratio', 'shared_account', 'duplicate_link', 'clip_removed', 'wrong_account', 'other') then
    perform internal.fail('VALIDATION_FAILED', 'signal');
  end if;
  if p_severity is null then
    perform internal.fail('VALIDATION_FAILED', 'severity');
  end if;
  v_note := internal.required_note(p_note);
  if v_status in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE');
  end if;
  select f.id into v_open from public.fraud_flags f where f.clip_id = p_clip and f.signal = p_signal and f.status = 'open';
  if found then
    -- Already asked. What this person noticed is written down all the same.
    perform internal.audit_write('fraud.flag_repeated', 'fraud_flags', v_open, null,
      jsonb_build_object('clip_id', p_clip, 'severity', p_severity, 'note', v_note));
    return jsonb_build_object('flag_id', v_open);
  end if;
  return jsonb_build_object('flag_id', internal.fraud_flag_open(p_clip, p_signal, p_severity, jsonb_build_object('note', v_note), authz.uid()));
end $$;

-- Where each platform's readings come from now, for those who enter them.
create function public.platform_sync_status()
returns table (platform public.platform_t, automatic boolean, clips int, failing int, last_ok_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.platform, internal.platform_sync_on(p.platform), count(k.id)::int,
         (count(*) filter (where r.attempts > 0))::int, max(r.last_ok_at)
    from unnest(enum_range(null::public.platform_t)) p (platform)
    left join (public.clips k join public.campaigns c on c.id = k.campaign_id and c.settled_at is null)
      on k.platform = p.platform and k.status not in ('rejected', 'reversed') and internal.clip_window_end(k.id) > now()
    left join public.platform_reads r on r.clip_id = k.id
   where authz.has_agency_role('reviewer', 'campaign_manager')
   group by p.platform order by p.platform
$$;

-- ── Who may call what ──────────────────────────────────────────────────────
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

