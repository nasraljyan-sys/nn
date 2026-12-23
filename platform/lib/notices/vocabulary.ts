/** The words of notifications that the database and the interface share. Pure: no server import. */

export const channels = ['in_app', 'email'] as const;
export type Channel = (typeof channels)[number];

/** Whose an event is: a panel, or both sides of support. */
export const eventPanels = ['admin', 'brand', 'clipper', 'both'] as const;

/** Every event of `internal.notification_events()` (0028); a unit test proves each has a name in both languages. */
export const eventKinds = [
  'clip.approved', 'clip.changes_requested', 'clip.rejected', 'clip.expired', 'clip.suspended', 'clip.reinstated', 'clip.reversed',
  'reward.released', 'balance.adjusted', 'withdrawal.approved', 'withdrawal.paid', 'withdrawal.rejected',
  'payout_method.verified', 'payout_method.refused', 'payout_method.changed', 'appeal.overturned', 'appeal.upheld', 'appeal.paid',
  'campaign.terms_updated', 'campaign.removed', 'campaign.paused_for_clippers', 'campaign.resumed_for_clippers', 'campaign.ended_for_clippers',
  'social_account.verified', 'social_account.refused', 'social_account.claim_lapsed', 'clipper.application_approved', 'clipper.application_rejected',
  'clipper.suspended', 'clipper.reinstated', 'clipper.banned',
  'campaign.returned', 'campaign.approved', 'campaign.active', 'campaign.paused', 'campaign.completed', 'campaign.settled', 'campaign.pause_request_dismissed',
  'campaign.budget_70', 'campaign.budget_90', 'clip.awaiting_opinion', 'invoice.issued', 'refund.completed', 'refund.carried', 'campaign.cancelled',
  'inquiry.received', 'clipper.applied', 'campaign.submitted', 'campaign.awaiting_funding', 'campaign.funded', 'campaign.pause_requested', 'campaign.assigned',
  'fraud.flag_opened', 'appeal.opened', 'appeal.owed', 'withdrawal.requested', 'payout_method.added', 'refund.requested', 'reward.reversal_shortfall', 'ledger.mismatch',
  'ticket.opened', 'ticket.message', 'ticket.assigned', 'ticket.answered', 'ticket.resolved', 'audience.accepted', 'audience.refused', 'audience.sent', 'erasure.requested',
] as const;
export type EventKind = (typeof eventKinds)[number];

type Dotless<T extends string> = T extends `${infer A}.${infer B}` ? `${A}_${B}` : T;
/** The message key of an event: a dot would read as a level of its own. */
export const eventKeyOf = (kind: EventKind) => kind.replace('.', '_') as Dotless<EventKind>;

/** The address a notification opens, when it is one of ours; anything else leads nowhere. */
export const linkOf = (link: string | null | undefined): string | null => (link && /^\/(admin|brand|clipper)(\/[A-Za-z0-9/_-]*)?(\?[A-Za-z0-9=&_-]*)?$/.test(link) ? link : null);

/** What the owner wrote for one event on one channel. */
export interface OwnText {
  subject_ar: string;
  subject_en: string | null;
  body_ar: string | null;
  body_en: string | null;
  active: boolean;
}
