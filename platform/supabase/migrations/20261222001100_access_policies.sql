-- Clip Mode · 0011 · Who can read what.
--
-- Rules of this file:
--   * `anon` gets nothing. Signed-in users get SELECT only; every write goes through a
--     command function, so no INSERT / UPDATE / DELETE is ever granted here.
--   * A table without a grant below stays closed (for example `jobs`).
--   * Columns that nobody should read through the API are left out of the grant itself.
--   * Clippers never read `campaigns` directly: the table holds the agency fee and the raw
--     budget. They read the view `clipper_campaigns`, which leaves those columns out.
--
-- The expected result for every role and every table is written down once, in
-- supabase/tests/access-matrix.ts, and tested from there.

-- ── Identity ───────────────────────────────────────────────────────────────
grant select on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated using (
  id = (select authz.uid()) or (select authz.is_agency())
);

grant select on public.organizations to authenticated;
create policy organizations_read on public.organizations for select to authenticated using (
  (select authz.is_agency()) or id = any ((select authz.brand_orgs())::uuid[])
);

grant select on public.memberships to authenticated;
create policy memberships_read on public.memberships for select to authenticated using (
  user_id = (select authz.uid())
  or (select authz.is_agency())
  or org_id = any ((select authz.brand_orgs())::uuid[])
);

-- The token hash is not readable by anyone through the API.
grant select (id, org_id, email, roles, permissions, expires_at, accepted_at, invited_by, created_at)
  on public.invitations to authenticated;
create policy invitations_read on public.invitations for select to authenticated using (
  (select authz.is_owner())
  or ((select authz.has_agency_role('campaign_manager')) and org_id <> (select authz.agency_org()))
  or org_id = any ((select authz.brand_orgs_with('manage_team'))::uuid[])
);

grant select on public.clipper_profiles to authenticated;
create policy clipper_profiles_read on public.clipper_profiles for select to authenticated using (
  user_id = (select authz.uid()) or (select authz.is_agency())
);

grant select on public.clipper_applications to authenticated;
create policy clipper_applications_read on public.clipper_applications for select to authenticated using (
  user_id = (select authz.uid()) or (select authz.has_agency_role('community'))
);

-- `oauth_token_ref` points at a stored secret and is never exposed.
grant select (id, clipper_id, platform, handle, platform_user_id, verification, verification_code,
              verified_by, verified_at, created_at, updated_at)
  on public.social_accounts to authenticated;
create policy social_accounts_read on public.social_accounts for select to authenticated using (
  clipper_id = (select authz.uid())
  or (select authz.has_agency_role('reviewer', 'community', 'campaign_manager'))
);

-- ── Campaigns ──────────────────────────────────────────────────────────────
grant select on public.files to authenticated;
create policy files_read on public.files for select to authenticated using (
  owner_user_id = (select authz.uid())
  or (select authz.is_agency())
  or org_id = any ((select authz.brand_orgs())::uuid[])
);

grant select on public.campaigns to authenticated;
create policy campaigns_read on public.campaigns for select to authenticated using (
  (select authz.is_agency()) or org_id = any ((select authz.brand_orgs())::uuid[])
);

grant select on public.campaign_terms_versions to authenticated;
create policy campaign_terms_versions_read on public.campaign_terms_versions for select to authenticated using (
  (select authz.is_agency()) or authz.brand_campaign(campaign_id)
);

grant select on public.campaign_assets to authenticated;
create policy campaign_assets_read on public.campaign_assets for select to authenticated using (
  (select authz.is_agency())
  or authz.brand_campaign(campaign_id)
  or (visible_to_clippers and authz.clipper_in_campaign(campaign_id))
);

grant select on public.campaign_participants to authenticated;
create policy campaign_participants_read on public.campaign_participants for select to authenticated using (
  (select authz.is_agency())
  or authz.brand_campaign(campaign_id)
  or clipper_id = (select authz.uid())
);

grant select on public.campaign_state_events to authenticated;
create policy campaign_state_events_read on public.campaign_state_events for select to authenticated using (
  (select authz.is_agency()) or authz.brand_campaign(campaign_id)
);

-- What a clipper may know about a campaign: no fee, no budget, no internal notes.
-- Open campaigns are listed for approved clippers; a campaign someone joined stays visible
-- to them after it ends, so their history does not disappear.
create view public.clipper_campaigns with (security_barrier = true) as
select c.id, c.code, c.title_ar, c.title_en, c.objective, c.audience_note, c.category, c.status,
       c.platforms, c.pricing_model, c.rate_per_1000, c.fixed_reward, c.min_views, c.clip_cap,
       c.clipper_cap, c.earning_window_days, c.hold_days, c.audience_rule, c.starts_at, c.ends_at,
       c.submissions_closed_at, c.current_terms_version, c.is_demo,
       o.name_ar as brand_name_ar, o.name_en as brand_name_en,
       coalesce(p.status = 'joined', false) as joined
  from public.campaigns c
  join public.organizations o on o.id = c.org_id
  left join public.campaign_participants p
    on p.campaign_id = c.id and p.clipper_id = authz.clipper_id()
 where authz.clipper_id() is not null
   and (
     (c.status = 'active' and authz.clipper_approved())
     or (p.clipper_id is not null and c.status in ('active', 'paused', 'completed', 'settled'))
   );
grant select on public.clipper_campaigns to authenticated;

-- The instructions of those campaigns, without the commercial snapshot kept beside them.
create view public.clipper_campaign_terms with (security_barrier = true) as
select t.campaign_id, t.version, t.body_ar, t.body_en, t.requirements, t.change_note, t.published_at
  from public.campaign_terms_versions t
 where exists (select 1 from public.clipper_campaigns c where c.id = t.campaign_id);
grant select on public.clipper_campaign_terms to authenticated;

-- ── Clips, review, views ───────────────────────────────────────────────────
grant select on public.clips to authenticated;
create policy clips_read on public.clips for select to authenticated using (
  (select authz.is_agency())
  or clipper_id = (select authz.uid())
  or authz.brand_campaign(campaign_id)
);

grant select on public.rejection_reasons to authenticated;
create policy rejection_reasons_read on public.rejection_reasons for select to authenticated using (true);

grant select on public.clip_reviews to authenticated;
create policy clip_reviews_read on public.clip_reviews for select to authenticated using (
  (select authz.is_agency()) or authz.clip_visible(clip_id)
);

grant select on public.view_snapshots to authenticated;
create policy view_snapshots_read on public.view_snapshots for select to authenticated using (
  (select authz.is_agency()) or authz.clip_visible(clip_id)
);

-- Fraud signals are internal: the clipper sees the outcome on the clip, not the signal.
grant select on public.fraud_flags to authenticated;
create policy fraud_flags_read on public.fraud_flags for select to authenticated using (
  (select authz.has_agency_role('campaign_manager', 'reviewer'))
);

grant select on public.appeals to authenticated;
create policy appeals_read on public.appeals for select to authenticated using (
  clipper_id = (select authz.uid())
  or (select authz.has_agency_role('campaign_manager', 'reviewer', 'community'))
);

-- ── Money ──────────────────────────────────────────────────────────────────
grant select on public.reward_accruals to authenticated;
create policy reward_accruals_read on public.reward_accruals for select to authenticated using (
  (select authz.has_agency_role('finance', 'campaign_manager')) or authz.clip_visible(clip_id)
);

grant select on public.funding_records to authenticated;
create policy funding_records_read on public.funding_records for select to authenticated using (
  (select authz.has_agency_role('finance', 'campaign_manager'))
  or authz.brand_campaign_with(campaign_id, 'view_billing')
);

-- The encrypted IBAN never leaves the database through the API; the last four digits do.
grant select (id, clipper_id, kind, holder_name, iban_last4, verified, archived_at, created_at)
  on public.payout_methods to authenticated;
create policy payout_methods_read on public.payout_methods for select to authenticated using (
  clipper_id = (select authz.uid()) or (select authz.has_agency_role('finance'))
);

grant select on public.withdrawals to authenticated;
create policy withdrawals_read on public.withdrawals for select to authenticated using (
  clipper_id = (select authz.uid()) or (select authz.has_agency_role('finance'))
);

-- The ledger itself: finance and the owner only. Everyone else reads summaries.
grant select on public.ledger_accounts, public.ledger_balances, public.ledger_transactions, public.ledger_entries
  to authenticated;
create policy ledger_accounts_read on public.ledger_accounts for select to authenticated using (
  (select authz.has_agency_role('finance')));
create policy ledger_balances_read on public.ledger_balances for select to authenticated using (
  (select authz.has_agency_role('finance')));
create policy ledger_transactions_read on public.ledger_transactions for select to authenticated using (
  (select authz.has_agency_role('finance')));
create policy ledger_entries_read on public.ledger_entries for select to authenticated using (
  (select authz.has_agency_role('finance')));

-- A brand sees its invoices once they are issued, and only with the billing permission.
grant select on public.invoices to authenticated;
create policy invoices_read on public.invoices for select to authenticated using (
  (select authz.has_agency_role('finance'))
  or (status <> 'draft' and org_id = any ((select authz.brand_orgs_with('view_billing'))::uuid[]))
);

grant select on public.invoice_lines to authenticated;
create policy invoice_lines_read on public.invoice_lines for select to authenticated using (
  (select authz.has_agency_role('finance'))
  or exists (select 1 from public.invoices i where i.id = invoice_id)   -- filtered by invoices_read
);

grant select on public.campaign_stats to authenticated;
create policy campaign_stats_read on public.campaign_stats for select to authenticated using (
  (select authz.is_agency()) or authz.brand_campaign(campaign_id)
);

grant select on public.clipper_stats to authenticated;
create policy clipper_stats_read on public.clipper_stats for select to authenticated using (
  clipper_id = (select authz.uid())
  or (select authz.has_agency_role('finance', 'campaign_manager', 'community'))
);

-- ── Operations ─────────────────────────────────────────────────────────────
grant select on public.settings to authenticated;
create policy settings_read on public.settings for select to authenticated using ((select authz.is_agency()));

grant select on public.notifications to authenticated;
create policy notifications_read on public.notifications for select to authenticated using (
  user_id = (select authz.uid())
);

grant select on public.notification_templates to authenticated;
create policy notification_templates_read on public.notification_templates for select to authenticated using (
  (select authz.has_agency_role('community'))
);

grant select on public.support_tickets to authenticated;
create policy support_tickets_read on public.support_tickets for select to authenticated using (
  opened_by = (select authz.uid())
  or assigned_to = (select authz.uid())
  or (select authz.has_agency_role('community', 'campaign_manager'))
);

-- Internal notes on a ticket are for the agency only.
grant select on public.ticket_messages to authenticated;
create policy ticket_messages_read on public.ticket_messages for select to authenticated using (
  exists (select 1 from public.support_tickets t where t.id = ticket_id)   -- filtered by support_tickets_read
  and (not internal or (select authz.is_agency()))
);

grant select on public.learning_articles to authenticated;
create policy learning_articles_read on public.learning_articles for select to authenticated using (
  (select authz.is_agency())
  or (published and (
        (audience = 'clipper' and (select authz.clipper_id()) is not null)
        or (audience = 'brand' and cardinality((select authz.brand_orgs())::uuid[]) > 0)))
);

-- The audit trail: the agency owner only (BR-1).
grant select on public.audit_log to authenticated;
create policy audit_log_read on public.audit_log for select to authenticated using ((select authz.is_owner()));

grant select on public.referrals to authenticated;
create policy referrals_read on public.referrals for select to authenticated using (
  referrer_clipper_id = (select authz.uid()) or (select authz.has_agency_role('community'))
);
