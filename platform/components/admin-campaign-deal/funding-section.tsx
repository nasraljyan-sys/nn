import { randomUUID } from 'node:crypto';
import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { FundingStateChip } from '@/components/campaigns/status-chips';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Facts, type Fact } from '@/components/ui/facts';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { fundingStateOf } from '@/lib/campaigns/offers';
import type { CampaignRow, Funding, FundingRecord, RecordStatus } from '@/lib/campaigns/types';
import { formatDateTime, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount } from '@/lib/money';
import { textLinkClass } from '@/components/auth/auth-shell';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { voidFundingAction } from '@/lib/finance/actions';
import { Link } from '@/lib/i18n/navigation';
import { ConfirmFunding, SettleCampaign } from './funding-commands';
import { FundingForm } from './funding-form';

const recordTone: Record<RecordStatus, ChipTone> = { pending: 'wait', confirmed: 'ok', failed: 'mute' };

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 border-t border-line-soft pt-4">
      <h3 className="text-body font-bold">{title}</h3>
      {children}
    </div>
  );
}

/**
 * The money of one campaign: what is due, what was received, and — for finance — recording,
 * confirming (BR-6.2) and settling (BR-2.8). Every figure carries whether it is simulated;
 * in simulation one sentence says that no real money moved (D7).
 */
export async function FundingSection({
  campaign,
  funding,
  records,
  invoices,
  can,
  locale,
}: {
  campaign: CampaignRow;
  funding: Funding | null;
  records: FundingRecord[];
  invoices: { id: string; number: string }[];
  can: { record: boolean; confirm: boolean; settle: boolean };
  locale: Locale;
}) {
  const t = await getTranslations('adminCampaignDeal.funding');
  const ts = await getTranslations('adminCampaignDeal.settle');
  const tc = await getTranslations('campaigns');
  const tp = await getTranslations('campaignParts');

  const cancelled = campaign.status === 'cancelled';
  const due = funding?.due ?? null;
  // Cancelled before any payment: there is nothing to say about money but that.
  const nothing = funding === null || (due === null && !cancelled) || (cancelled && !funding.funded && records.length === 0);
  if (nothing) {
    return (
      <div id="funding" className="min-w-0 scroll-mt-24">
        <Card title={t('title')}>
          <p className="text-small max-w-[75ch] text-muted">{t(cancelled ? 'neverFunded' : 'noTerms')}</p>
        </Card>
      </div>
    );
  }

  const { simulated } = funding;
  const money = (halalas: number) => <Amount halalas={halalas} locale={locale} simulated={simulated} />;
  const state = fundingStateOf(funding);
  const ready = state === 'ready';
  const over = campaign.status === 'completed' || campaign.status === 'settled' || cancelled;
  const settled = campaign.settled_at !== null;

  const dueLines: Fact[] = due
    ? [
        { label: tc('terms.rewards_budget'), value: money(due.rewards) },
        { label: tc('terms.fee_amount'), value: money(due.fee) },
        // No basis, no figure: a zero would read as "no VAT is due".
        due.vat_base === 'undecided'
          ? { label: t('vat'), value: <span className="text-small font-medium text-muted">{tc('vatBase.undecided')}</span> }
          : { label: t('vat'), value: money(due.vat), note: `${formatPercent(due.vat_rate, locale)} · ${tc(`vatBase.${due.vat_base}`)}` },
        { label: t('total'), value: money(due.total) },
      ]
    : [];

  return (
    <div id="funding" className="min-w-0 scroll-mt-24">
      <Card
        title={t('title')}
        lead={simulated ? t('simulatedLead') : undefined}
        // Once a cancelled campaign's money went back, how far its funding had come says nothing.
        action={cancelled && !funding.funded ? undefined : <FundingStateChip state={state} />}
      >
        {due ? (
          <Part title={t(cancelled ? 'wasDue' : 'due')}>
            <Facts items={dueLines} />
          </Part>
        ) : null}

        <Part title={t('receivedTitle')}>
          {cancelled ? null : (
            <Facts
              items={[
                { label: t('received'), value: money(funding.received) },
                { label: t('clientBalance'), value: money(funding.client_balance), note: funding.funded ? ts('refundableNote') : t('clientBalanceNote') },
              ]}
            />
          )}
          <DataTable
            caption={t('records')}
            rows={records}
            rowKey={(record) => record.id}
            empty={<p className="text-small text-muted">{t('noRecords')}</p>}
            columns={[
              { key: 'amount', header: t('columns.amount'), cell: (record) => <Amount halalas={record.amount} locale={locale} simulated={record.is_simulated} /> },
              { key: 'method', header: t('columns.method'), cell: (record) => tc(`method.${record.method}`) },
              { key: 'status', header: t('columns.status'), cell: (record) => <StatusChip tone={recordTone[record.status]}>{tc(`record.${record.status}`)}</StatusChip> },
              { key: 'at', header: t('columns.at'), cell: (record) => formatDateTime(record.created_at, locale) },
              ...(can.record && records.some((record) => record.status === 'pending')
                ? [
                    {
                      key: 'void',
                      header: t('columns.correct'),
                      cell: (record: FundingRecord) =>
                        record.status === 'pending' ? (
                          <ReasonDialog
                            trigger={t('void')}
                            tone="danger"
                            triggerVariant="text"
                            title={t('voidTitle')}
                            body={<p>{t('voidBody')}</p>}
                            reasonLabel={t('voidReason')}
                            confirm={t('void')}
                            pending={t('voiding')}
                            cancel={tp('goBack')}
                            action={voidFundingAction}
                            hidden={{ record_id: record.id }}
                          />
                        ) : (
                          '—'
                        ),
                    },
                  ]
                : []),
            ]}
          />
          {records.some((record) => record.status === 'failed') ? <p className="text-small max-w-[75ch] text-muted">{t('failedNote')}</p> : null}
          {invoices.length > 0 ? (
            <ul aria-label={t('invoices')} className="flex flex-wrap gap-x-6 gap-y-2">
              {invoices.map((invoice) => (
                <li key={invoice.id}>
                  <Link href={`/admin/invoices/${invoice.id}`} className={textLinkClass}>
                    {t.rich('invoice', { number: () => <bdi dir="ltr">{invoice.number}</bdi> })}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </Part>

        {/* Drawn for as long as the campaign is not over, so that what a command answered outlives its button. */}
        {over || !due ? null : can.record || can.confirm || funding.funded ? (
          <div className="flex min-w-0 flex-col gap-4 empty:hidden">
            {can.confirm && !ready ? (
              <p className="text-small max-w-[75ch] font-semibold">
                {t.rich('short', { amount: () => <Amount halalas={due.total - funding.client_balance} locale={locale} simulated={simulated} /> })}
              </p>
            ) : null}
            <ConfirmFunding campaignId={campaign.id} offered={can.confirm && ready} />
            {can.record ? (
              <FundingForm
                campaignId={campaign.id}
                idempotencyKey={randomUUID()}
                recordCount={records.length}
                amountHint={t('amountHint', { total: formatAmount(due.total) })}
                another={ready}
              />
            ) : null}
          </div>
        ) : (
          <p className="text-small max-w-[75ch] text-muted">{t('byFinance')}</p>
        )}

        {over ? (
          <Part title={ts('title')}>
            {can.settle ? (
              <>
                <p className="text-small max-w-[75ch]">{ts('what')}</p>
                <DefinitionList items={[{ label: ts('unspent'), value: money(funding.budget_balance) }]} />
              </>
            ) : campaign.status === 'completed' ? (
              <p className="text-small max-w-[75ch] text-muted">{ts('byFinance')}</p>
            ) : settled ? (
              <p className="text-small max-w-[75ch]">{ts('settledOn', { date: formatDateTime(campaign.settled_at ?? '', locale) })}</p>
            ) : cancelled && !funding.funded ? (
              <p className="text-small max-w-[75ch]">{ts('refunded')}</p>
            ) : (
              <p className="text-small max-w-[75ch] text-muted">{ts('byFinance')}</p>
            )}
            <SettleCampaign campaignId={campaign.id} offered={can.settle} simulated={simulated} />
            {settled || cancelled ? (
              <>
                <DefinitionList items={[{ label: ts('refundable'), value: money(funding.refundable), note: ts('refundableNote') }]} />
                {can.record ? (
                  <Link href="/admin/withdrawals?show=refunds" className={textLinkClass}>
                    {ts('toRefunds')}
                  </Link>
                ) : null}
              </>
            ) : null}
          </Part>
        ) : null}
      </Card>
    </div>
  );
}
