// THE ACCESS MATRIX — who sees which rows, for every table and view in `public`.
//
// This file is the single place where read access is specified (TEST-PLAN §4).
// The test next to it runs every line against the database for every persona, and fails
// when a table exists that is not listed here. To change who can read something:
// change the policy in a migration AND the line here; one without the other fails.
//
// Reading a line:   object      the table or view
//                   label       an SQL expression naming each row after its owner
//                   see         who sees which labels ('all' = every row in the test world)
// Anyone not named in `see` gets no rows. `anon` is never named: it is refused everywhere.
// `closed` objects are refused to everyone; only functions inside the database touch them.
import { AGENCY, BRAND_A, CLIPPERS, type Persona } from './world';

export type Visible = readonly string[] | 'all';
export interface Rule {
  object: string;
  label?: string;
  see?: Array<[who: Persona | readonly Persona[], rows: Visible]>;
  /** Everyone sees their own row (label = persona name). */
  self?: boolean;
  closed?: boolean;
}

// The outer table is always aliased `o`; a bare column name means a column of that table.
const lab = (column: string) =>
  `(select l.label from test_world.labels l where l.id = ${column.includes('.') ? column : `o.${column}`})`;
const ROW = `'row'`;
const invoiceLabel = (org: string, status: string) => `${lab(org)} || ':' || ${status}::text`;

export const matrix: Rule[] = [
  // ── Identity ─────────────────────────────────────────────────────────────
  { object: 'profiles', label: lab('id'), self: true, see: [[AGENCY, 'all']] },
  { object: 'organizations', label: lab('id'), see: [[AGENCY, 'all'], [BRAND_A, ['A']], ['ownerB', ['B']]] },
  {
    object: 'memberships',
    label: `${lab('org_id')} || ':' || ${lab('user_id')}`,
    see: [
      [AGENCY, 'all'],
      ['owner_aal1', ['agency:owner']],
      [BRAND_A, ['A:billingA', 'A:memberA', 'A:ownerA', 'A:suspendedA', 'A:teamA']],
      ['ownerB', ['B:ownerB']],
    ],
  },
  {
    object: 'invitations',
    label: lab('org_id'),
    see: [['owner', 'all'], ['manager', ['A', 'B']], [['ownerA', 'teamA'], ['A']], ['ownerB', ['B']]],
  },
  { object: 'clipper_profiles', label: lab('user_id'), self: true, see: [[AGENCY, 'all']] },
  { object: 'clipper_applications', label: lab('user_id'), self: true, see: [[['owner', 'manager', 'community'], 'all']] },
  // Requests from the public site: read by the people who follow them up.
  { object: 'inquiries', label: lab('id'), see: [[['owner', 'manager', 'community'], 'all']] },
  {
    object: 'social_accounts',
    label: lab('clipper_id'),
    self: true,
    see: [[['owner', 'manager', 'reviewer', 'community'], 'all']],
  },

  // ── Campaigns ────────────────────────────────────────────────────────────
  // A clipper reaches a file only as content shown to clippers, in a running campaign they are in.
  {
    object: 'files',
    label: lab('id'),
    // 'fLeft' is a campaign file uploaded by applicantZ, who is not on client A's team: absent from their line on purpose.
    see: [[AGENCY, 'all'], [BRAND_A, ['fA', 'fA2', 'fLeft']], ['ownerB', ['fB', 'fB2']], ['clipperX', ['fA']], ['clipperY', ['fB']]],
  },
  // Clippers are deliberately absent: the table holds the agency fee and the raw budget.
  { object: 'campaigns', label: lab('id'), see: [[AGENCY, 'all'], [BRAND_A, ['A', 'draftA']], ['ownerB', ['B']]] },
  { object: 'campaign_terms_versions', label: lab('campaign_id'), see: [[AGENCY, 'all'], [BRAND_A, ['A']], ['ownerB', ['B']]] },
  {
    object: 'campaign_assets',
    label: `${lab('campaign_id')} || case when visible_to_clippers then ':open' else ':hidden' end`,
    see: [
      [AGENCY, 'all'],
      [BRAND_A, ['A:hidden', 'A:open']],
      ['ownerB', ['B:hidden', 'B:open']],
      ['clipperX', ['A:open']],
      ['clipperY', ['B:open']],
    ],
  },
  {
    object: 'campaign_participants',
    label: `${lab('campaign_id')} || ':' || ${lab('clipper_id')}`,
    see: [
      [AGENCY, 'all'],
      [BRAND_A, ['A:clipperX']],
      ['ownerB', ['B:clipperY']],
      ['clipperX', ['A:clipperX']],
      ['clipperY', ['B:clipperY']],
    ],
  },
  { object: 'campaign_state_events', label: lab('campaign_id'), see: [[AGENCY, 'all'], [BRAND_A, ['A']], ['ownerB', ['B']]] },
  // Campaign A is active; campaign B is paused and only its participant (clipperY) keeps seeing it.
  { object: 'clipper_campaigns', label: lab('id'), see: [['clipperX', ['A']], ['clipperY', ['A', 'B']]] },
  { object: 'clipper_campaign_terms', label: lab('campaign_id'), see: [['clipperX', ['A']], ['clipperY', ['A', 'B']]] },

  // ── Clips, review, views ─────────────────────────────────────────────────
  {
    object: 'clips',
    label: lab('id'),
    see: [[AGENCY, 'all'], [BRAND_A, ['X']], ['ownerB', ['Y']], ['clipperX', ['X']], ['clipperY', ['Y']]],
  },
  {
    object: 'rejection_reasons',
    label: ROW,
    see: [[[...AGENCY, ...BRAND_A, ...CLIPPERS, 'ownerB', 'owner_aal1', 'outsider', 'suspendedA'], ['row']]],
  },
  // The agency only — rows of either side (clip X holds one of each). The table carries who
  // decided and what was written to whom; the clipper and the client's members read what is
  // theirs through clip_detail(), clipper_clips() and brand_clips().
  { object: 'clip_reviews', label: `${lab('clip_id')} || ':' || reviewer_side::text`, see: [[AGENCY, 'all']] },
  {
    // A reading that waits for approval is the agency's alone (BR-4.3).
    object: 'view_snapshots',
    label: `${lab('clip_id')} || ':' || status::text`,
    see: [[AGENCY, 'all'], [BRAND_A, ['X:approved']], ['ownerB', ['Y:approved']], ['clipperX', ['X:approved']], ['clipperY', ['Y:approved']]],
  },
  { object: 'fraud_flags', label: lab('clip_id'), see: [[['owner', 'manager', 'reviewer'], 'all']] },
  { object: 'appeals', label: lab('clipper_id'), self: true, see: [[['owner', 'manager', 'reviewer', 'community'], 'all']] },

  // ── Money ────────────────────────────────────────────────────────────────
  {
    object: 'reward_accruals',
    label: lab('clip_id'),
    see: [
      [['owner', 'finance', 'manager'], 'all'],
      [BRAND_A, ['X']],
      ['ownerB', ['Y']],
      ['clipperX', ['X']],
      ['clipperY', ['Y']],
    ],
  },
  {
    object: 'reward_holds',
    label: lab('clip_id'),
    see: [[['owner', 'finance', 'manager'], 'all'], ['clipperX', ['X']], ['clipperY', ['Y']]],
  },
  { object: 'reward_reversals', label: lab('clip_id'), see: [[['owner', 'finance', 'manager'], 'all']] },
  {
    object: 'funding_records',
    label: lab('campaign_id'),
    see: [[['owner', 'finance', 'manager'], 'all'], [['ownerA', 'billingA'], ['A']], ['ownerB', ['B']]],
  },
  { object: 'payout_methods', label: lab('clipper_id'), self: true, see: [[['owner', 'finance'], 'all']] },
  { object: 'withdrawals', label: lab('clipper_id'), self: true, see: [[['owner', 'finance'], 'all']] },
  { object: 'ledger_accounts', label: ROW, see: [[['owner', 'finance'], ['row']]] },
  { object: 'ledger_balances', label: ROW, see: [[['owner', 'finance'], ['row']]] },
  { object: 'ledger_transactions', label: ROW, see: [[['owner', 'finance'], ['row']]] },
  { object: 'ledger_entries', label: ROW, see: [[['owner', 'finance'], ['row']]] },
  {
    object: 'invoices',
    label: invoiceLabel('org_id', 'status'),
    see: [[['owner', 'finance'], 'all'], [['ownerA', 'billingA'], ['A:issued']], ['ownerB', ['B:issued']]],
  },
  {
    object: 'invoice_lines',
    label: `(select ${invoiceLabel('i.org_id', 'i.status')} from public.invoices i where i.id = invoice_id)`,
    see: [[['owner', 'finance'], 'all'], [['ownerA', 'billingA'], ['A:issued']], ['ownerB', ['B:issued']]],
  },
  { object: 'campaign_stats', label: lab('campaign_id'), see: [[AGENCY, 'all'], [BRAND_A, ['A']], ['ownerB', ['B']]] },
  {
    object: 'clipper_stats',
    label: lab('clipper_id'),
    self: true,
    see: [[['owner', 'finance', 'manager', 'community'], 'all']],
  },

  // ── Operations ───────────────────────────────────────────────────────────
  { object: 'settings', label: ROW, see: [[AGENCY, ['row']]] },
  { object: 'notifications', label: lab('user_id'), self: true },
  { object: 'notification_templates', label: ROW, see: [[['owner', 'community'], ['row']]] },
  {
    object: 'support_tickets',
    label: lab('opened_by'),
    self: true,
    see: [[['owner', 'community', 'manager'], 'all'], ['reviewer', ['clipperX']]],   // assigned to the reviewer
  },
  {
    object: 'ticket_messages',
    label: `(select ${lab('t.opened_by')} from public.support_tickets t where t.id = ticket_id)
            || case when internal then ':internal' else ':public' end`,
    see: [
      [['owner', 'community', 'manager'], 'all'],
      ['reviewer', ['clipperX:internal', 'clipperX:public']],
      ['clipperX', ['clipperX:public']],
      ['ownerA', ['ownerA:public']],
    ],
  },
  {
    object: 'learning_articles',
    label: 'slug',
    see: [[AGENCY, 'all'], [CLIPPERS, ['clipper-pub']], [[...BRAND_A, 'ownerB'], ['brand-pub']]],
  },
  { object: 'audit_log', label: ROW, see: [['owner', ['row']]] },
  { object: 'referrals', label: lab('referrer_clipper_id'), self: true, see: [[['owner', 'community'], 'all']] },

  // ── Never reachable through the API ──────────────────────────────────────
  // Read through their reader functions only.
  { object: 'refunds', closed: true },
  { object: 'email_deliveries', closed: true },
  { object: 'platform_reads', closed: true },
  { object: 'audience_proofs', closed: true },
  { object: 'erasure_requests', closed: true },
  { object: 'reconciliation_runs', closed: true },
  { object: 'jobs', closed: true },
  { object: 'session_activity', closed: true },
  { object: 'rate_limit_events', closed: true },
];

/**
 * Columns unreadable by any API role: secrets and references to secrets, and columns that only
 * a reader function hands out — who checked an account, opened a clip or entered a reading,
 * a reading's proof, and what a clipper wrote to the reviewer.
 */
export const hiddenColumns: Array<[table: string, column: string]> = [
  ['invitations', 'token_hash'],
  ['social_accounts', 'oauth_token_ref'],
  ['social_accounts', 'verified_by'],
  ['social_accounts', 'check_requested_at'],
  ['social_accounts', 'checked_at'],
  ['social_accounts', 'check_note'],
  ['clips', 'review_started_by'],
  ['clips', 'resubmit_note'],
  ['view_snapshots', 'recorded_by'],
  ['view_snapshots', 'approved_by'],
  ['view_snapshots', 'evidence_file_id'],
  ['view_snapshots', 'note'],
  ['appeals', 'decided_by'],
  ['appeals', 'review_id'],
  ['appeals', 'owed'],
  ['appeals', 'owed_paid'],
  ['appeals', 'owed_txn_id'],
  ['appeals', 'owed_paid_at'],
  ['payout_methods', 'iban_encrypted'],
  ['payout_methods', 'decided_by'],
  ['withdrawals', 'prepared_by'],
  ['withdrawals', 'approved_by'],
  ['withdrawals', 'approved_at'],
  ['withdrawals', 'paid_by'],
  ['withdrawals', 'idempotency_key'],
];

/** Columns a clipper must never be offered about a campaign (TEST-PLAN §4). */
export const clipperCampaignForbiddenColumns = ['fee_amount', 'fee_model', 'rewards_budget', 'requested_budget', 'review_reserve_pct', 'status_reason', 'managed_by', 'created_by', 'org_id'];

/** Functions callable through the API, per role. Everything else in `public` is refused. */
export const callable: Record<'anon' | 'authenticated' | 'service_role_only', string[]> = {
  anon: ['invite_preview', 'open_campaigns', 'signup_options'],
  authenticated: [
    'adjustable_accounts',
    'appeals_queue',
    'audit_entries',
    'brand_clips',
    'brand_performance',
    'campaign_content',
    'campaign_funding',
    'campaign_managers',
    'campaign_participants_list',
    'campaign_report',
    'campaign_reports_list',
    'campaign_timeline',
    'campaign_views_by_day',
    'client_billing',
    'clients_refundable',
    'clip_audience',
    'clip_counts',
    'clip_detail',
    'clip_figures',
    'clip_review_queue',
    'clip_reward_detail',
    'clipper_application_options',
    'clipper_applications_list',
    'clipper_clip_results',
    'clipper_clips',
    'clipper_file',
    'clipper_overview',
    'clipper_rewards',
    'clipper_withdrawals',
    'clips_due_reading',
    'cmd_accept_invite',
    'cmd_account_erase',
    'cmd_appeal_decide',
    'cmd_appeal_open',
    'cmd_appeal_pay_owed',
    'cmd_appeal_withdraw',
    'cmd_article_publish',
    'cmd_article_save',
    'cmd_audience_proof_decide',
    'cmd_audience_proof_submit',
    'cmd_campaign_activate',
    'cmd_campaign_add_asset',
    'cmd_campaign_add_link',
    'cmd_campaign_approve',
    'cmd_campaign_assign_manager',
    'cmd_campaign_cancel',
    'cmd_campaign_complete',
    'cmd_campaign_create_draft',
    'cmd_campaign_dismiss_pause_request',
    'cmd_campaign_join',
    'cmd_campaign_leave',
    'cmd_campaign_pause',
    'cmd_campaign_prepare_upload',
    'cmd_campaign_publish_terms',
    'cmd_campaign_remove_asset',
    'cmd_campaign_remove_participant',
    'cmd_campaign_request_pause',
    'cmd_campaign_resume',
    'cmd_campaign_return',
    'cmd_campaign_set_asset_visibility',
    'cmd_campaign_set_cover',
    'cmd_campaign_set_terms',
    'cmd_campaign_settle',
    'cmd_campaign_submit',
    'cmd_campaign_update_draft',
    'cmd_client_create',
    'cmd_client_set_status',
    'cmd_client_update',
    'cmd_clip_client_review',
    'cmd_clip_reinstate',
    'cmd_clip_resubmit',
    'cmd_clip_reverse',
    'cmd_clip_review',
    'cmd_clip_start_review',
    'cmd_clip_submit',
    'cmd_clip_suspend',
    'cmd_clipper_ban',
    'cmd_clipper_decide_application',
    'cmd_clipper_reinstate',
    'cmd_clipper_suspend',
    'cmd_clipper_unban',
    'cmd_complete_signup',
    'cmd_erasure_cancel',
    'cmd_erasure_request',
    'cmd_file_open',
    'cmd_fraud_flag_escalate',
    'cmd_fraud_flag_raise',
    'cmd_fraud_flag_resolve',
    'cmd_funding_confirm',
    'cmd_funding_record',
    'cmd_funding_void',
    'cmd_invite_member',
    'cmd_ledger_adjust',
    'cmd_ledger_export',
    'cmd_notifications_read',
    'cmd_payout_method_add',
    'cmd_payout_method_decide',
    'cmd_reconcile',
    'cmd_refund_cancel',
    'cmd_refund_complete',
    'cmd_refund_request',
    'cmd_rejection_reason_save',
    'cmd_remove_member',
    'cmd_revoke_invite',
    'cmd_setting_update',
    'cmd_social_account_add',
    'cmd_social_account_remove',
    'cmd_social_account_request_check',
    'cmd_social_account_verify',
    'cmd_submit_clipper_application',
    'cmd_template_reset',
    'cmd_template_save',
    'cmd_ticket_assign',
    'cmd_ticket_open',
    'cmd_ticket_reply',
    'cmd_ticket_set_status',
    'cmd_update_inquiry',
    'cmd_update_member',
    'cmd_update_profile',
    'cmd_view_proof_prepare',
    'cmd_view_reading_approve',
    'cmd_view_reading_record',
    'cmd_view_reading_reject',
    'cmd_withdrawal_approve',
    'cmd_withdrawal_cancel',
    'cmd_withdrawal_pay',
    'cmd_withdrawal_reject',
    'cmd_withdrawal_request',
    'erasure_requests_list',
    'finance_summary',
    'fraud_flags_queue',
    'invite_preview',
    'invoice_detail',
    'ledger_list',
    'ledger_overview',
    'my_erasure',
    'my_notifications',
    'my_social_accounts',
    'my_tickets',
    'my_unread',
    'notification_templates_list',
    'open_campaigns',
    'operations_overview',
    'payout_methods_queue',
    'platform_sync_status',
    'refunds_queue',
    'reward_holds_list',
    'reward_totals',
    'session_context',
    'settings_list',
    'signup_options',
    'social_accounts_queue',
    'support_staff',
    'team_members',
    'ticket_detail',
    'tickets_queue',
    'upload_rules',
    'view_reading_counts',
    'view_readings_queue',
    'withdrawals_queue',
  ],
  service_role_only: [
    'campaign_cover',
    'cmd_email_done',
    'cmd_emails_claim',
    'cmd_file_attest',
    'cmd_file_release',
    'cmd_login_closed',
    'cmd_platform_read_done',
    'cmd_platform_reads_claim',
    'cmd_proof_removed',
    'cmd_rate_limit',
    'cmd_run_due_campaigns',
    'cmd_run_due_clips',
    'cmd_run_due_rewards',
    'cmd_run_reconciliation',
    'cmd_submit_inquiry',
    'expired_proofs',
    'upload_orphans',
  ],
};
