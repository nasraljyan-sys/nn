import 'server-only';
import { cache } from 'react';
import { pageOf, rangeOf } from '@/lib/campaigns/paging';
import { dataOf, known } from '@/lib/campaigns/read';
import type { Page } from '@/lib/campaigns/types';
import { createClient } from '@/lib/supabase/server';
import * as n from './narrow';
import type { TxnKind } from './vocabulary';

/**
 * Withdrawals, billing, reports and the ledger: always through the person's own session and
 * the readers made for each side (0026, 0027). Someone a reader is not for gets an empty
 * page or null.
 */

const paged = <T>(rows: unknown[] | null, page: number, read: (row: unknown) => T | null): Page<T> => {
  const { rows: shown, ...rest } = pageOf(rows ?? [], page);
  return { ...rest, rows: known(shown.map(read)) };
};

export async function myWithdrawals(): Promise<n.MyWithdrawals | null> {
  const supabase = await createClient();
  return n.myWithdrawalsOf(dataOf('withdrawals', await supabase.rpc('clipper_withdrawals')));
}

export async function withdrawalsQueue({ show, page }: { show: 'open' | 'paid' | 'closed'; page: number }): Promise<Page<n.QueuedWithdrawal>> {
  const supabase = await createClient();
  return paged(dataOf('withdrawals', await supabase.rpc('withdrawals_queue', { p_show: show }).range(...rangeOf(page))), page, n.queuedWithdrawalOf);
}

export async function payoutMethodsQueue(): Promise<n.QueuedMethod[]> {
  const supabase = await createClient();
  return known((dataOf('payout methods', await supabase.rpc('payout_methods_queue')) ?? []).map(n.queuedMethodOf));
}

export async function refunds(): Promise<{ clients: n.RefundableClient[]; items: n.QueuedRefund[] }> {
  const supabase = await createClient();
  const [clients, items] = await Promise.all([supabase.rpc('clients_refundable'), supabase.rpc('refunds_queue')]);
  return { clients: known((dataOf('refundable', clients) ?? []).map(n.refundableClientOf)), items: known((dataOf('refunds', items) ?? []).map(n.queuedRefundOf)) };
}

/** How many wait in each of the page's queues. */
export async function financeCounts(): Promise<{ open: number; methods: number; refunds: number }> {
  const supabase = await createClient();
  const head = { count: 'exact', head: true } as const;
  const [open, methods, waiting] = await Promise.all([
    supabase.rpc('withdrawals_queue', { p_show: 'open' }, head),
    supabase.rpc('payout_methods_queue', undefined, head),
    supabase.rpc('refunds_queue', undefined, head).eq('status', 'requested'),
  ]);
  dataOf('withdrawals', open);
  dataOf('payout methods', methods);
  dataOf('refunds', waiting);
  return { open: open.count ?? 0, methods: methods.count ?? 0, refunds: waiting.count ?? 0 };
}

export async function clientBilling(orgId: string): Promise<n.Billing | null> {
  const supabase = await createClient();
  return n.billingOf(dataOf('billing', await supabase.rpc('client_billing', { p_org: orgId })));
}

export const invoice = cache(async (id: string): Promise<n.Invoice | null> => {
  const supabase = await createClient();
  return n.invoiceOf(dataOf('invoice', await supabase.rpc('invoice_detail', { p_invoice: id })));
});

/** The campaign's invoice and credit notes, for whoever may see its billing (RLS decides). */
export async function campaignInvoices(campaignId: string): Promise<{ id: string; number: string }[]> {
  const supabase = await createClient();
  return dataOf('invoices', await supabase.from('invoices').select('id, number').eq('campaign_id', campaignId).neq('status', 'draft').order('issued_at')) ?? [];
}

export interface LedgerFilter {
  kind?: TxnKind;
  campaign?: string;
  /** ISO moments; `to` is not included. */
  from?: string;
  to?: string;
  page: number;
}
export const LEDGER_PAGE = 50;
export async function ledgerEntries(filter: LedgerFilter): Promise<{ rows: n.Txn[]; total: number }> {
  const supabase = await createClient();
  const rows = dataOf('ledger', await supabase.rpc('ledger_list', { p_kind: filter.kind, p_campaign: filter.campaign, p_from: filter.from, p_to: filter.to, p_page: filter.page }));
  const shown = known((rows ?? []).map(n.txnOf));
  return { rows: shown, total: shown[0]?.total ?? 0 };
}

export async function ledgerOverview(): Promise<n.LedgerOverview | null> {
  const supabase = await createClient();
  return n.ledgerOverviewOf(dataOf('ledger', await supabase.rpc('ledger_overview')));
}

/** Empty for anybody but the owner. */
export async function adjustableAccounts(): Promise<n.Adjustable[]> {
  const supabase = await createClient();
  return known((dataOf('accounts', await supabase.rpc('adjustable_accounts')) ?? []).map(n.adjustableOf));
}

export async function financeSummary(from: string, to: string): Promise<n.Summary | null> {
  const supabase = await createClient();
  return n.summaryOf(dataOf('summary', await supabase.rpc('finance_summary', { p_from: from, p_to: to })));
}

export async function reportsList(orgId?: string): Promise<n.ListedReport[]> {
  const supabase = await createClient();
  return known((dataOf('reports', await supabase.rpc('campaign_reports_list', { p_org: orgId })) ?? []).map(n.listedReportOf));
}

/** Null for a campaign that was never funded, and for whoever may not open it. */
export const campaignReport = cache(async (id: string): Promise<n.Report | null> => {
  const supabase = await createClient();
  return n.reportOf(dataOf('report', await supabase.rpc('campaign_report', { p_campaign: id })));
});
