'use server';

import { plain, runCommand } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import * as v from '@/lib/validation/finance';

/**
 * Withdrawals, refunds and the ledger. Same path as every other action
 * (lib/campaigns/command.ts): who may do it, in which state, with which balance, and whether
 * a second person is needed is decided by the command.
 */

type Act = (previous: FormState, form: FormData) => Promise<FormState>;

export const addPayoutMethodAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.methodInput, ['holder_name'], (person, d) => person.rpc('cmd_payout_method_add', { p_holder_name: d.holder_name })));

export const requestWithdrawalAction: Act = async (_previous, form) =>
  plain(
    await runCommand(form, v.withdrawalInput, ['amount', 'method_id', 'idempotency_key'], (person, d) =>
      person.rpc('cmd_withdrawal_request', { p_amount: d.amount, p_method: d.method_id, p_idempotency_key: d.idempotency_key }),
    ),
  );

export const cancelWithdrawalAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.withdrawalIdInput, ['withdrawal_id'], (person, d) => person.rpc('cmd_withdrawal_cancel', { p_withdrawal: d.withdrawal_id })));

export const approveWithdrawalAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.withdrawalIdInput, ['withdrawal_id'], (person, d) => person.rpc('cmd_withdrawal_approve', { p_withdrawal: d.withdrawal_id })));

export const payWithdrawalAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.payInput, ['withdrawal_id', 'reference'], (person, d) => person.rpc('cmd_withdrawal_pay', { p_withdrawal: d.withdrawal_id, p_reference: d.reference })));

export const rejectWithdrawalAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.refuseInput, ['withdrawal_id', 'reason'], (person, d) => person.rpc('cmd_withdrawal_reject', { p_withdrawal: d.withdrawal_id, p_reason: d.reason })));

export const verifyMethodAction: Act = async (_previous, form) =>
  plain(
    await runCommand(form, v.methodIdInput, ['method_id'], (person, d) =>
      person.rpc('cmd_payout_method_decide', { p_method: d.method_id, p_verified: true, p_note: null as unknown as string }),
    ),
  );

export const refuseMethodAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.methodRefusalInput, ['method_id', 'reason'], (person, d) => person.rpc('cmd_payout_method_decide', { p_method: d.method_id, p_verified: false, p_note: d.reason })));

export const requestRefundAction: Act = async (_previous, form) =>
  plain(
    await runCommand(form, v.refundInput, ['org_id', 'kind', 'amount', 'reason', 'idempotency_key'], (person, d) =>
      person.rpc('cmd_refund_request', { p_org: d.org_id, p_kind: d.kind, p_amount: d.amount, p_reason: d.reason, p_idempotency_key: d.idempotency_key }),
    ),
  );

export const completeRefundAction: Act = async (_previous, form) =>
  plain(
    await runCommand(form, v.refundDoneInput, ['refund_id', 'reference'], (person, d) =>
      person.rpc('cmd_refund_complete', { p_refund: d.refund_id, p_reference: d.reference as string }),
    ),
  );

export const cancelRefundAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.refundCancelInput, ['refund_id', 'reason'], (person, d) => person.rpc('cmd_refund_cancel', { p_refund: d.refund_id, p_reason: d.reason })));

export const voidFundingAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.fundingVoidInput, ['record_id', 'reason'], (person, d) => person.rpc('cmd_funding_void', { p_record: d.record_id, p_reason: d.reason })));

export const payOwedAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.appealIdInput, ['appeal_id'], (person, d) => person.rpc('cmd_appeal_pay_owed', { p_appeal: d.appeal_id })));

export const adjustLedgerAction: Act = async (_previous, form) =>
  plain(
    await runCommand(form, v.adjustInput, ['account', 'direction', 'amount', 'reason', 'idempotency_key'], (person, d) =>
      person.rpc('cmd_ledger_adjust', { p_account: d.account, p_add: d.direction === 'add', p_amount: d.amount, p_reason: d.reason, p_idempotency_key: d.idempotency_key }),
    ),
  );

export const reconcileAction: Act = async (_previous, form) => plain(await runCommand(form, v.nothing, [], (person) => person.rpc('cmd_reconcile')));
