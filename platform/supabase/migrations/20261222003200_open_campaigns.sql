-- Clip Mode · 0032 · What the closed trial needs from the database (decision D16).
--
-- Four changes the owner approved on 29 December 2026 (docs/redesign/BACKEND-PROPOSAL.md):
--   1. a visitor reads the open campaigns: title, field, reward, platforms and the share of
--      the budget that is left. Never the budget itself (BR-8.3), and never whose campaign it is;
--   2. a real campaign may have a cover: one of the pictures in its content, with the name of
--      who allowed its use;
--   3. the hourly check of the ledger no longer raises a false alarm for a campaign that was
--      cancelled before it ran;
--   4. the views of a campaign day by day, added up here instead of one reading at a time.
-- No recorded amount changes, and nobody loses or gains a right they had.

-- ── 1. The check of a campaign's spending (BR-6.16) ────────────────────────
-- What came back from the campaign's own budget, and nothing else. A campaign cancelled before
-- it ran also returns the fee, the VAT and money not yet allocated; those never were in the
-- rewards budget, so taking them off it made a difference where there was none.
create or replace function internal.campaign_ledger_spent(p_campaign uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(case when t.kind = 'campaign_funded' and e.direction = 'credit' then e.amount
                           when t.kind = 'campaign_settled' and e.direction = 'debit' then -e.amount end), 0)::bigint
         - internal.ledger_balance_of('campaign_budget', null, p_campaign) - internal.ledger_balance_of('campaign_reserved', null, p_campaign)
    from public.ledger_transactions t
    join public.ledger_entries e on e.txn_id = t.id
    join public.ledger_accounts a on a.id = e.account_id and a.kind = 'campaign_budget'
   where t.campaign_id = p_campaign and t.kind in ('campaign_funded', 'campaign_settled')
$$;

-- ── 2. The cover of a campaign ─────────────────────────────────────────────
-- A picture the campaign already holds, so it went through the same upload and the same look
-- inside the file. The name is what makes it a cover: no picture stands in public without it.
alter table public.campaigns
  add column cover_file_id uuid references public.files (id),
  add column cover_allowed_by text check (cover_allowed_by is null or length(btrim(cover_allowed_by)) between 1 and 120),
  add constraint campaigns_cover_permission check ((cover_file_id is null) = (cover_allowed_by is null));
create unique index campaigns_cover_file on public.campaigns (cover_file_id) where cover_file_id is not null;

-- A cover is sent to every visitor through the application, whose host refuses an answer much
-- larger than this. The application shows it resized; this is the limit of the original.
create function internal.cover_max_bytes() returns bigint
language sql immutable set search_path = '' as $$
  select 4 * 1024 * 1024::bigint
$$;

-- Makes a picture of the campaign's content its cover, or (without a picture) takes the cover
-- away. The agency only: it is the agency that answers for what the public sees. A cover can
-- be taken away at any time, because a permission can be.
create function public.cmd_campaign_set_cover(p_campaign uuid, p_asset uuid, p_allowed_by text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
  v_file public.files;
  v_name text;
begin
  if p_asset is null then
    if v_row.cover_file_id is null then
      return;
    end if;
    update public.campaigns set cover_file_id = null, cover_allowed_by = null where id = p_campaign;
    perform internal.audit_write('campaign.cover_removed', 'campaigns', p_campaign,
      jsonb_build_object('file_id', v_row.cover_file_id, 'allowed_by', v_row.cover_allowed_by), null);
    return;
  end if;

  if not internal.campaign_takes_content(v_row.status) then
    perform internal.fail('INVALID_STATE');
  end if;
  select f.* into v_file
    from public.campaign_assets a join public.files f on f.id = a.file_id
   where a.id = p_asset and a.campaign_id = p_campaign and f.removed_at is null;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if internal.upload_class(v_file.mime) is distinct from 'image' then
    perform internal.fail('FILE_TYPE_NOT_ALLOWED');
  end if;
  if v_file.size_bytes > internal.cover_max_bytes() then
    perform internal.fail('COVER_TOO_LARGE');
  end if;
  v_name := internal.clean_name(p_allowed_by, 120);
  if v_row.cover_file_id = v_file.id and v_row.cover_allowed_by = v_name then
    return;
  end if;
  update public.campaigns set cover_file_id = v_file.id, cover_allowed_by = v_name where id = p_campaign;
  perform internal.audit_write('campaign.cover_set', 'campaigns', p_campaign,
    case when v_row.cover_file_id is null then null
         else jsonb_build_object('file_id', v_row.cover_file_id, 'allowed_by', v_row.cover_allowed_by) end,
    jsonb_build_object('file_id', v_file.id, 'allowed_by', v_name));
end $$;

-- A picture that leaves the content leaves the cover too.
create function internal.campaign_cover_gone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.campaigns set cover_file_id = null, cover_allowed_by = null where cover_file_id = old.id;
  return old;
end $$;
create trigger files_cover_gone before delete on public.files
  for each row execute function internal.campaign_cover_gone();

-- Where a cover is kept, for the application server alone (GET /api/covers/<file>). It answers
-- for a file that is a cover at this moment and for no other, whatever is asked.
create function public.campaign_cover(p_file uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('bucket', f.bucket, 'path', f.path, 'mime', f.mime)
    from public.campaigns c join public.files f on f.id = c.cover_file_id
   where c.cover_file_id = p_file and f.removed_at is null
$$;

-- As in 0024, and the cover. Its columns are what a clipper may know (BR-8.3).
create or replace view public.clipper_campaigns with (security_barrier = true) as
select c.id, c.code, c.title_ar, c.title_en, c.objective, c.audience_note, c.category, c.status,
       c.platforms, c.pricing_model, c.rate_per_1000, c.fixed_reward, c.min_views, c.clip_cap,
       c.clipper_cap, c.earning_window_days, c.hold_days, c.audience_rule, c.starts_at, c.ends_at,
       c.submissions_closed_at, c.current_terms_version, c.is_demo,
       o.name_ar as brand_name_ar, o.name_en as brand_name_en,
       coalesce(p.status = 'joined', false) as joined,
       (select greatest(0, least(100, floor(b.balance * 100.0 / c.rewards_budget)))::int
          from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
         where a.kind = 'campaign_budget' and a.campaign_id = c.id and c.rewards_budget > 0) as budget_remaining_pct,
       p.accepted_terms_version,
       p.status as participation,
       coalesce(c.min_views_mode, (select s.value #>> '{}' from public.settings s where s.key = 'min_views_mode'), 'threshold') as min_views_mode,
       c.cover_file_id
  from public.campaigns c
  join public.organizations o on o.id = c.org_id
  left join public.campaign_participants p
    on p.campaign_id = c.id and p.clipper_id = authz.clipper_id()
 where authz.clipper_id() is not null
   and (
     (c.status = 'active' and authz.clipper_approved())
     or (p.clipper_id is not null and c.status in ('active', 'paused', 'completed', 'settled'))
   );

-- ── 3. The open campaigns, for anybody ─────────────────────────────────────
-- A campaign that a clipper could join today: running, before its end, and still taking clips.
-- One of them when its code is given, or all, the newest first. What is left out is left out on
-- purpose: the budget and every amount in it, the agency's fee, the client's name, the limits
-- per clip and per clipper, and the instructions. An approved clipper reads those after signing in.
create function public.open_campaigns(p_code text default null)
returns table (
  id uuid, code text, title_ar text, title_en text, category text, platforms public.platform_t[],
  pricing_model public.pricing_t, rate_per_1000 bigint, fixed_reward bigint, min_views bigint, min_views_mode text,
  budget_remaining_pct int, cover_file_id uuid, is_demo boolean
)
language sql stable security definer set search_path = '' as $$
  select c.id, c.code, c.title_ar, c.title_en, c.category, c.platforms,
         c.pricing_model, c.rate_per_1000, c.fixed_reward, c.min_views,
         coalesce(c.min_views_mode, (select s.value #>> '{}' from public.settings s where s.key = 'min_views_mode'), 'threshold'),
         (select greatest(0, least(100, floor(b.balance * 100.0 / c.rewards_budget)))::int
            from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
           where a.kind = 'campaign_budget' and a.campaign_id = c.id and c.rewards_budget > 0),
         c.cover_file_id, c.is_demo
    from public.campaigns c
   where c.status = 'active' and c.submissions_closed_at is null and c.ends_at > now()
     and (p_code is null or c.code = upper(p_code))
   order by c.starts_at desc, c.code desc
   limit 200
$$;

-- ── 4. A campaign's approved views by day ──────────────────────────────────
-- For whoever may read its report (`campaign_report`), added up in one pass. A clip is worth its
-- highest reading so far (BR-4.4), so a reading adds what it has above the ones before it, on the
-- Riyadh day it was read; all the days together are the total the report states.
create function public.campaign_views_by_day(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if authz.uid() is null or not (authz.has_agency_role('finance', 'campaign_manager') or authz.brand_campaign(p_campaign)) then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('day', d.day, 'platform', d.platform, 'views', d.views) order by d.day, d.platform)
      from (
        select to_char(r.captured_at at time zone 'Asia/Riyadh', 'YYYY-MM-DD') as day, r.platform, sum(r.views - r.before) as views
          from (
            select k.platform, s.captured_at, s.views,
                   coalesce(max(s.views) over (partition by s.clip_id order by s.captured_at, s.id
                                               rows between unbounded preceding and 1 preceding), 0) as before
              from public.clips k
              join public.view_snapshots s on s.clip_id = k.id and s.status = 'approved' and s.counted
             where k.campaign_id = p_campaign and k.status in ('approved', 'suspended')) r
         where r.views > r.before
         group by 1, 2) d), '[]'::jsonb);
end $$;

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
  public.cmd_account_erase(uuid),
  -- the cover of a campaign, and its views by day
  public.cmd_campaign_set_cover(uuid, uuid, text),
  public.campaign_views_by_day(uuid)
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options(), public.open_campaigns(text) to anon, authenticated;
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
  public.cmd_login_closed(uuid),
  public.campaign_cover(uuid)
to service_role;

