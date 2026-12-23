import { campaignStatuses, platforms, pricingModels } from '@/lib/campaigns/vocabulary';
import { figureOf, totalFigureOf } from '@/lib/results/narrow';
import { shaped, type Fields } from '@/lib/shape';
import { accountKinds, invoiceKinds, payoutBlocks, payoutKinds, paymentStatuses, problemKinds, refundKinds, refundStatuses, txnKinds, vatBases, withdrawalStatuses } from './vocabulary';

/**
 * What the readers of 0026 and 0027 answer, looked at value by value (lib/shape.ts).
 * Amounts are halalas and are passed on as they came.
 *
 * Pure: the loaders of lib/finance use them, and so may a test.
 */

type Shape<F extends (value: unknown) => unknown> = NonNullable<ReturnType<F>>;

const campaign = (from: Fields) => ({
  campaign_code: from.textOrNull('campaign_code'),
  campaign_title_ar: from.textOrNull('campaign_title_ar'),
  campaign_title_en: from.textOrNull('campaign_title_en'),
});
const client = (from: Fields) => ({ client_ar: from.text('client_ar'), client_en: from.textOrNull('client_en') });

// ── A clipper's withdrawals ──────────────────────────────────────────────────
const myMethodOf = shaped((from) => ({
  id: from.text('id'),
  kind: from.one('kind', payoutKinds),
  holder_name: from.text('holder_name'),
  verified: from.flag('verified'),
  usable_from: from.text('usable_from'),
}));
const myWithdrawalOf = shaped((from) => ({
  id: from.text('id'),
  amount: from.count('amount'),
  status: from.one('status', withdrawalStatuses),
  created_at: from.text('created_at'),
  paid_at: from.textOrNull('paid_at'),
  reference: from.textOrNull('reference'),
  note: from.textOrNull('note'),
  holder_name: from.text('holder_name'),
  is_simulated: from.flag('is_simulated'),
}));
export type MyWithdrawal = Shape<typeof myWithdrawalOf>;

/** The answer of `clipper_withdrawals()`. */
export const myWithdrawalsOf = shaped((from) => ({
  available: from.count('available'),
  withdrawing: from.count('withdrawing'),
  paid: from.count('paid'),
  is_simulated: from.flag('is_simulated'),
  minimum: from.count('minimum'),
  frozen: from.flag('frozen'),
  approved: from.flag('approved'),
  change_delay_hours: from.count('change_delay_hours'),
  method: from.partOrNull('method', myMethodOf),
  refused: from.partOrNull('refused', shaped((r) => ({ holder_name: r.text('holder_name'), note: r.text('note') }))),
  items: from.list('items', myWithdrawalOf),
}));
export type MyWithdrawals = Shape<typeof myWithdrawalsOf>;

// ── Finance's queues ─────────────────────────────────────────────────────────
export const queuedWithdrawalOf = shaped((from) => ({
  withdrawal_id: from.text('withdrawal_id'),
  clipper_id: from.text('clipper_id'),
  clipper_name: from.text('clipper_name'),
  full_name: from.text('full_name'),
  amount: from.count('amount'),
  status: from.one('status', withdrawalStatuses),
  method_kind: from.one('method_kind', payoutKinds),
  holder_name: from.text('holder_name'),
  created_at: from.text('created_at'),
  approved_at: from.textOrNull('approved_at'),
  approved_by_name: from.textOrNull('approved_by_name'),
  paid_at: from.textOrNull('paid_at'),
  paid_by_name: from.textOrNull('paid_by_name'),
  reference: from.textOrNull('reference'),
  note: from.textOrNull('note'),
  blocked: from.oneOrNull('blocked', payoutBlocks),
  conflict: from.flag('conflict'),
  approved_by_me: from.flag('approved_by_me'),
  dual_control: from.flag('dual_control'),
  is_simulated: from.flag('is_simulated'),
}));
export type QueuedWithdrawal = Shape<typeof queuedWithdrawalOf>;

export const queuedMethodOf = shaped((from) => ({
  method_id: from.text('method_id'),
  clipper_id: from.text('clipper_id'),
  clipper_name: from.text('clipper_name'),
  full_name: from.text('full_name'),
  kind: from.one('kind', payoutKinds),
  holder_name: from.text('holder_name'),
  created_at: from.text('created_at'),
  replaces: from.flag('replaces'),
}));
export type QueuedMethod = Shape<typeof queuedMethodOf>;

export const queuedRefundOf = shaped((from) => ({
  refund_id: from.text('refund_id'),
  ...client(from),
  kind: from.one('kind', refundKinds),
  amount: from.count('amount'),
  status: from.one('status', refundStatuses),
  reason: from.text('reason'),
  reference: from.textOrNull('reference'),
  created_at: from.text('created_at'),
  prepared_by_name: from.text('prepared_by_name'),
  prepared_by_me: from.flag('prepared_by_me'),
  completed_at: from.textOrNull('completed_at'),
  completed_by_name: from.textOrNull('completed_by_name'),
  cancel_note: from.textOrNull('cancel_note'),
  dual_control: from.flag('dual_control'),
  is_simulated: from.flag('is_simulated'),
}));
export type QueuedRefund = Shape<typeof queuedRefundOf>;

export const refundableClientOf = shaped((from) => ({
  org_id: from.text('org_id'),
  ...client(from),
  refundable: from.count('refundable'),
  open_refund: from.flag('open_refund'),
  is_simulated: from.flag('is_simulated'),
}));
export type RefundableClient = Shape<typeof refundableClientOf>;

// ── A client's billing ───────────────────────────────────────────────────────
export const billingOf = shaped((from) => ({
  balance: from.count('balance'),
  refundable: from.count('refundable'),
  is_simulated: from.flag('is_simulated'),
  invoices: from.list('invoices', shaped((i) => ({ id: i.text('id'), number: i.text('number'), kind: i.one('kind', invoiceKinds), total: i.count('total'), issued_at: i.text('issued_at'), ...campaign(i), is_simulated: i.flag('is_simulated') }))),
  payments: from.list('payments', shaped((p) => ({ id: p.text('id'), amount: p.count('amount'), status: p.one('status', paymentStatuses), created_at: p.text('created_at'), ...campaign(p), is_simulated: p.flag('is_simulated') }))),
  refunds: from.list(
    'refunds',
    shaped((r) => ({
      id: r.text('id'),
      kind: r.one('kind', refundKinds),
      amount: r.count('amount'),
      status: r.one('status', refundStatuses),
      created_at: r.text('created_at'),
      completed_at: r.textOrNull('completed_at'),
      reference: r.textOrNull('reference'),
      is_simulated: r.flag('is_simulated'),
    })),
  ),
}));
export type Billing = Shape<typeof billingOf>;

export const invoiceOf = shaped((from) => ({
  id: from.text('id'),
  number: from.text('number'),
  kind: from.one('kind', invoiceKinds),
  subtotal: from.count('subtotal'),
  vat: from.count('vat'),
  vat_base: from.oneOrNull('vat_base', vatBases),
  vat_rate: ((rate) => (typeof rate === 'number' ? rate : null))(from.raw('vat_rate')),
  total: from.count('total'),
  issued_at: from.text('issued_at'),
  is_tax_invoice: from.flag('is_tax_invoice'),
  is_simulated: from.flag('is_simulated'),
  ...client(from),
  cr_number: from.textOrNull('cr_number'),
  vat_number: from.textOrNull('vat_number'),
  campaign_id: from.textOrNull('campaign_id'),
  ...campaign(from),
  lines: from.list('lines', shaped((l) => ({ ar: l.text('ar'), en: l.textOrNull('en'), amount: l.count('amount') }))),
}));
export type Invoice = Shape<typeof invoiceOf>;

// ── The ledger ───────────────────────────────────────────────────────────────
export const txnOf = shaped((from) => ({
  txn_id: from.text('txn_id'),
  kind: from.one('kind', txnKinds),
  created_at: from.text('created_at'),
  amount: from.count('amount'),
  memo: from.textOrNull('memo'),
  actor_name: from.textOrNull('actor_name'),
  campaign_id: from.textOrNull('campaign_id'),
  campaign_code: from.textOrNull('campaign_code'),
  is_simulated: from.flag('is_simulated'),
  entries: from.list(
    'entries',
    shaped((e) => ({ account: e.one('account', accountKinds), owner_ar: e.textOrNull('owner_ar'), owner_en: e.textOrNull('owner_en'), direction: e.one('direction', ['debit', 'credit'] as const), amount: e.count('amount') })),
  ),
  total: from.count('total'),
}));
export type Txn = Shape<typeof txnOf>;

const balancesOf = shaped((from) => Object.fromEntries(accountKinds.map((kind) => [kind, from.raw(kind) === undefined ? 0 : from.figure(kind)])) as Record<(typeof accountKinds)[number], number>);
export const ledgerOverviewOf = shaped((from) => ({
  is_simulated: from.flag('is_simulated'),
  balances: from.part('balances', balancesOf),
  transactions: from.count('transactions'),
  last_run: from.partOrNull(
    'last_run',
    shaped((r) => ({
      at: r.text('at'),
      ok: r.flag('ok'),
      problems: r.list('problems', shaped((p) => ({ problem: p.one('problem', problemKinds), ref: p.textOrNull('ref'), expected: p.figure('expected'), actual: p.figure('actual') }))),
    })),
  ),
}));
export type LedgerOverview = Shape<typeof ledgerOverviewOf>;

export const adjustableOf = shaped((from) => ({
  account_id: from.text('account_id'),
  kind: from.one('kind', accountKinds),
  owner_ar: from.textOrNull('owner_ar'),
  owner_en: from.textOrNull('owner_en'),
  balance: from.count('balance'),
}));
export type Adjustable = Shape<typeof adjustableOf>;

export const summaryOf = shaped((from) => ({
  received: from.figure('received'),
  fees: from.figure('fees'),
  vat: from.figure('vat'),
  rewards: from.figure('rewards'),
  reversed: from.figure('reversed'),
  paid: from.figure('paid'),
  refunded: from.figure('refunded'),
  is_simulated: from.flag('is_simulated'),
}));
export type Summary = Shape<typeof summaryOf>;

// ── Reports ──────────────────────────────────────────────────────────────────
export const listedReportOf = shaped((from) => ({
  campaign_id: from.text('campaign_id'),
  code: from.text('code'),
  title_ar: from.text('title_ar'),
  title_en: from.textOrNull('title_en'),
  ...client(from),
  status: from.one('status', campaignStatuses),
  ends_at: from.textOrNull('ends_at'),
  settled_at: from.textOrNull('settled_at'),
  budget: from.count('budget'),
  spent: from.count('spent'),
  figure: from.part('figure', totalFigureOf),
  is_simulated: from.flag('is_simulated'),
}));
export type ListedReport = Shape<typeof listedReportOf>;

export const reportOf = shaped((from) => ({
  id: from.text('id'),
  code: from.text('code'),
  title_ar: from.text('title_ar'),
  title_en: from.textOrNull('title_en'),
  status: from.one('status', campaignStatuses),
  org_id: from.text('org_id'),
  ...client(from),
  starts_at: from.textOrNull('starts_at'),
  ends_at: from.textOrNull('ends_at'),
  settled_at: from.textOrNull('settled_at'),
  made_at: from.text('made_at'),
  is_simulated: from.flag('is_simulated'),
  pricing: from.part('pricing', shaped((p) => ({ model: p.one('model', pricingModels), rate_per_1000: p.countOrNull('rate_per_1000'), fixed_reward: p.countOrNull('fixed_reward') }))),
  money: from.part('money', shaped((m) => ({ budget: m.count('budget'), spent: m.count('spent'), reserved: m.count('reserved'), remaining: m.count('remaining'), returned: m.count('returned') }))),
  billing: from.partOrNull('billing', shaped((b) => ({ fee: b.count('fee'), vat: b.count('vat'), total: b.count('total') }))),
  views: from.part('views', totalFigureOf),
  cost_per_1000: from.countOrNull('cost_per_1000'),
  clips: from.part('clips', shaped((c) => ({ submitted: c.count('submitted'), approved: c.count('approved'), rejected: c.count('rejected'), reversed: c.count('reversed'), clippers: c.count('clippers') }))),
  platforms: from.list('platforms', shaped((p) => ({ platform: p.one('platform', platforms), figure: p.part('figure', totalFigureOf) }))),
  rows: from.list(
    'rows',
    shaped((r) => ({
      clip_id: r.text('clip_id'),
      platform: r.one('platform', platforms),
      url: r.text('url'),
      handle: r.text('handle'),
      submitted_at: r.text('submitted_at'),
      figure: r.partOrNull('figure', figureOf),
      reward: r.count('reward'),
    })),
  ),
  ledger: from.partOrNull('ledger', shaped((l) => ({ spent: l.figure('spent'), matches: l.flag('matches') }))),
}));
export type Report = Shape<typeof reportOf>;

/** One entry of the exported file. */
export const exportedOf = shaped((from) => ({
  created_at: from.text('created_at'),
  txn_id: from.text('txn_id'),
  kind: from.one('kind', txnKinds),
  account: from.one('account', accountKinds),
  owner_name: from.textOrNull('owner_name'),
  direction: from.one('direction', ['debit', 'credit'] as const),
  amount: from.count('amount'),
  campaign_code: from.textOrNull('campaign_code'),
  memo: from.textOrNull('memo'),
  is_simulated: from.flag('is_simulated'),
}));
