import type { ChipTone } from '@/components/ui/status-chip';

/**
 * The words of withdrawals, refunds, invoices and the ledger that the database and the
 * interface share (0025–0027). Pure: no server import.
 */

export const withdrawalStatuses = ['requested', 'approved', 'paid', 'rejected', 'cancelled'] as const;
export type WithdrawalStatus = (typeof withdrawalStatuses)[number];
export const withdrawalTone: Record<WithdrawalStatus, ChipTone> = { requested: 'wait', approved: 'info', paid: 'ok', rejected: 'no', cancelled: 'mute' };

export const payoutKinds = ['simulated', 'iban'] as const;

/** What finance's page shows: requests to work on, those done, methods to verify, clients' refunds. */
export const withdrawalShows = ['open', 'paid', 'closed', 'methods', 'refunds'] as const;
export type WithdrawalShow = (typeof withdrawalShows)[number];

/** Why money may not leave (`internal.payout_block`, 0026). The agency's alone. */
export const payoutBlocks = ['frozen', 'clipper', 'flag', 'suspended_clip'] as const;

export const refundKinds = ['refund', 'carry_over'] as const;
export const refundStatuses = ['requested', 'completed', 'cancelled'] as const;
export const refundTone: Record<(typeof refundStatuses)[number], ChipTone> = { requested: 'wait', completed: 'ok', cancelled: 'mute' };

export const invoiceKinds = ['fee', 'budget', 'credit_note', 'campaign'] as const;
export const paymentStatuses = ['pending', 'confirmed', 'failed'] as const;
export const vatBases = ['fee_only', 'full'] as const;

export const txnKinds = [
  'funding_recorded', 'funding_voided', 'campaign_funded', 'reward_reserved', 'reserve_released', 'reward_accrued', 'reward_released', 'reward_reversed',
  'withdrawal_requested', 'withdrawal_paid', 'withdrawal_rejected', 'withdrawal_cancelled', 'campaign_settled', 'refund_paid', 'balance_carried', 'appeal_settled', 'manual_adjustment',
] as const;
/** Kinds whose note a person typed; the system's own notes are for whoever reads the database. */
export const notedKinds: readonly TxnKind[] = ['funding_voided', 'withdrawal_paid', 'withdrawal_rejected', 'refund_paid', 'balance_carried', 'manual_adjustment'];
export type TxnKind = (typeof txnKinds)[number];

export const accountKinds = [
  'client_funding', 'campaign_budget', 'campaign_reserved', 'clipper_pending', 'clipper_available', 'clipper_withdrawing', 'payout_clearing',
  'client_refundable', 'agency_fees', 'vat_payable', 'adjustments', 'external',
] as const;
export type AccountKind = (typeof accountKinds)[number];

/** What the reconciliation can find (`internal.ledger_checks`, 0027). */
export const problemKinds = [
  'BALANCE_MISMATCH', 'TXN_UNBALANCED', 'LEDGER_NOT_ZERO', 'BALANCE_ROW_MISSING', 'WITHDRAWING_MISMATCH', 'PENDING_MISMATCH', 'PAID_MISMATCH', 'SPENT_MISMATCH',
] as const;
