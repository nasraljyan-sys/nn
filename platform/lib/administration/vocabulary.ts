import type { IconName } from '@/components/ui/icon';

/**
 * The words of the agency's administration that the database and the interface share.
 * Pure: no server import.
 */

/** The queues of `operations_overview()`, in the order they are shown, and where each is worked. */
export const queues = {
  clips: { href: '/admin/review', icon: 'review' },
  readings: { href: '/admin/views', icon: 'eye' },
  flags: { href: '/admin/flags', icon: 'flag' },
  appeals: { href: '/admin/appeals', icon: 'scale' },
  campaigns: { href: '/admin/campaigns?status=in_review', icon: 'megaphone' },
  pauses: { href: '/admin/campaigns?status=active', icon: 'clock' },
  funding: { href: '/admin/campaigns?status=approved', icon: 'wallet' },
  withdrawals: { href: '/admin/withdrawals', icon: 'upload' },
  methods: { href: '/admin/withdrawals?show=methods', icon: 'check' },
  refunds: { href: '/admin/withdrawals?show=refunds', icon: 'receipt' },
  applications: { href: '/admin/clippers', icon: 'users' },
  accounts: { href: '/admin/accounts', icon: 'link' },
  requests: { href: '/admin/requests', icon: 'inbox' },
  tickets: { href: '/admin/support', icon: 'support' },
} as const satisfies Record<string, { href: string; icon: IconName }>;
export type QueueName = keyof typeof queues;
export const queueNames = Object.keys(queues) as [QueueName, ...QueueName[]];

/** Settings the screen offers, with the shape of their value (`internal.setting_rules()`, 0024). */
export const settingKinds = {
  require_dual_control: 'bool',
  min_views_mode: 'choice',
  hold_days: 'int',
  earning_window_days: 'int',
  close_submissions_pct: 'int',
  fix_window_hours: 'int',
  appeal_window_days: 'int',
  fraud_thresholds: 'map',
  evidence_retention_months: 'int',
  clipper_signup: 'choice',
  clipper_min_age: 'int',
  social_accounts_max: 'int',
  social_account_claim_hours: 'int',
  campaign_content_max_items: 'int',
  upload_limits_mb: 'map',
  min_withdrawal: 'amount',
  payouts_frozen: 'bool',
  payout_method_change_delay_hours: 'int',
  vat_base: 'choice',
  vat_rate: 'decimal',
  invite_ttl_days: 'int',
  reauth_window_minutes: 'int',
  session_idle_minutes_agency: 'int',
  session_idle_minutes_other: 'int',
  rate_limits: 'limits',
} as const;
export type SettingKey = keyof typeof settingKinds;
export type SettingKind = (typeof settingKinds)[SettingKey];
export const settingKeys = Object.keys(settingKinds) as [SettingKey, ...SettingKey[]];

/** The screen's sections. Every key above is in one of them (a unit test holds the two together). */
export const settingGroups = {
  rewards: ['require_dual_control', 'min_views_mode', 'hold_days', 'earning_window_days', 'close_submissions_pct'],
  review: ['fix_window_hours', 'appeal_window_days', 'fraud_thresholds', 'evidence_retention_months'],
  clippers: ['clipper_signup', 'clipper_min_age', 'social_accounts_max', 'social_account_claim_hours'],
  payouts: ['payouts_frozen', 'min_withdrawal', 'payout_method_change_delay_hours'],
  tax: ['vat_base', 'vat_rate'],
  content: ['campaign_content_max_items', 'upload_limits_mb'],
  access: ['invite_ttl_days', 'reauth_window_minutes', 'session_idle_minutes_agency', 'session_idle_minutes_other'],
  limits: ['rate_limits'],
} as const satisfies Record<string, readonly SettingKey[]>;
export type SettingGroup = keyof typeof settingGroups;

/** The figures of the settings that hold several, each saved on its own. */
export const settingParts = {
  fraud_thresholds: ['view_jump_pct'],
  upload_limits_mb: ['video', 'image', 'document'],
} as const;

/** The actions a request limit is counted for. A name that is not here is shown as it is written. */
export const limitNames = [
  'sign_in', 'mfa_verify', 'password_reset', 'sign_up', 'inquiry', 'clip_submit', 'clip_submit_attempt', 'social_account_add', 'file_upload', 'proof_upload', 'withdrawal_request', 'ticket_open', 'ticket_reply', 'read',
] as const;

/** Settings that exist and are not changed here, with why. */
export const fixedSettings = {
  ledger_mode: 'approval',
  payment_provider: 'approval',
  leaderboard_enabled: 'undecided',
  email_provider: 'mail',
  platform_sync: 'platforms',
  referrals_enabled: 'undecided',
} as const;

/** The first part of an action's name in the audit log. */
export const auditGroups = [
  'campaign', 'clip', 'reading', 'reward', 'fraud', 'appeal', 'funding', 'withdrawal', 'payout_method', 'refund', 'invoice', 'ledger', 'clipper', 'social_account', 'client', 'team', 'account', 'setting', 'rejection_reason', 'inquiry', 'ticket', 'article', 'template', 'file', 'audience', 'erasure',
] as const;

/** Every action the database writes down. One that is not here is shown by its name. */
export const auditActions = [
  'account.brand_created', 'account.clipper_applied', 'appeal.opened', 'appeal.owed_paid', 'appeal.overturned', 'appeal.upheld', 'appeal.withdrawn', 'article.published', 'article.saved', 'article.unpublished',
  'campaign.active', 'campaign.approved', 'campaign.asset_added', 'campaign.asset_removed', 'campaign.asset_visibility', 'campaign.cancelled', 'campaign.completed',
  'campaign.cover_removed', 'campaign.cover_set', 'campaign.created', 'campaign.draft', 'campaign.draft_updated', 'campaign.funding_refunded', 'campaign.in_review', 'campaign.left', 'campaign.manager_assigned',
  'campaign.participant_removed', 'campaign.pause_request_dismissed', 'campaign.pause_requested', 'campaign.paused', 'campaign.settled', 'campaign.submissions_closed', 'campaign.submissions_reopened',
  'campaign.terms_accepted', 'campaign.terms_published', 'campaign.terms_set', 'client.active', 'client.created', 'client.suspended', 'client.updated',
  'clip.approved', 'clip.changes_requested', 'clip.client_opinion', 'clip.expired', 'clip.reinstated', 'clip.rejected', 'clip.resubmitted', 'clip.reversed',
  'clip.review_started', 'clip.submitted', 'clip.suspended', 'clipper.application_approved', 'clipper.application_rejected', 'clipper.application_submitted',
  'clipper.application_updated', 'clipper.banned', 'clipper.reinstated', 'clipper.suspended', 'clipper.unbanned', 'file.expired', 'file.opened',
  'fraud.flag_cleared', 'fraud.flag_confirmed', 'fraud.flag_escalated', 'fraud.flag_raised', 'fraud.flag_repeated', 'funding.confirmed', 'funding.recorded', 'funding.voided',
  'inquiry.received', 'inquiry.updated', 'invoice.issued', 'ledger.adjusted', 'ledger.exported', 'payout_method.added', 'payout_method.refused', 'payout_method.verified',
  'refund.cancelled', 'refund.completed', 'refund.requested', 'reading.approved', 'reading.recorded', 'reading.rejected', 'rejection_reason.saved', 'reward.released', 'setting.updated',
  'social_account.added', 'social_account.check_requested', 'social_account.claim_lapsed', 'social_account.refused', 'social_account.removed', 'social_account.verified',
  'template.reset', 'template.saved', 'ticket.assigned', 'ticket.closed', 'ticket.opened', 'ticket.resolved',
  'team.invite_accepted', 'team.invite_revoked', 'team.invited', 'team.member_removed', 'team.member_updated', 'team.owner_granted',
  'withdrawal.approved', 'withdrawal.cancelled', 'withdrawal.paid', 'withdrawal.rejected', 'withdrawal.requested',
  'audience.accepted', 'audience.refused', 'audience.sent', 'erasure.cancelled', 'erasure.done', 'erasure.requested',
] as const;
export type AuditAction = (typeof auditActions)[number];

/** The message key of an action: a dot would read as a level of its own. */
export const auditKeyOf = (action: AuditAction) => action.replace('.', '_') as AuditKey;
type Dotless<T extends string> = T extends `${infer A}.${infer B}` ? `${A}_${B}` : T;
export type AuditKey = Dotless<AuditAction>;

/** The page of the record an entry is about, where it has one. */
export function auditHref(entity: string, id: string | null): string | null {
  if (id === null) return null;
  if (entity === 'campaigns') return `/admin/campaigns/${id}`;
  if (entity === 'clips') return `/admin/review/${id}`;
  if (entity === 'support_tickets') return `/admin/support/${id}`;
  if (entity === 'learning_articles') return `/admin/content/${id}`;
  if (entity === 'clipper_profiles') return `/admin/clippers/${id}`;
  return null;
}
