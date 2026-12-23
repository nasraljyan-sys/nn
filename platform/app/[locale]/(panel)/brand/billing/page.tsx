import { getTranslations } from 'next-intl/server';
import { brandCan } from '@/lib/auth/permissions';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clientBilling } from '@/lib/finance/data';
import { refundTone } from '@/lib/finance/vocabulary';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'billing' }, ({ t }) => t('billing.title'));

const paymentTone: Record<'pending' | 'confirmed' | 'failed', ChipTone> = { pending: 'wait', confirmed: 'ok', failed: 'mute' };

/** The client's money with the agency: what stands to their credit, their invoices, payments and refunds. */
export default async function BillingPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/billing');
  const t = await getTranslations('billing');
  const tr = await getTranslations('campaigns.record');
  const tf = await getTranslations('adminWithdrawals.refunds');
  const header = <PageHeader eyebrow={<LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />} title={t('title')} lead={t('lead')} />;
  const billing = brandCan(brand, 'view_billing') ? await clientBilling(brand.org_id) : null;
  if (!billing) {
    return (
      <PanelShell context={context} panel="brand" current="billing">
        {header}
        <EmptyState icon="lock" title={t('noAccess')} body={t('noAccessBody')} />
      </PanelShell>
    );
  }
  const { is_simulated: simulated } = billing;
  const campaignOf = (row: { campaign_title_ar: string | null; campaign_title_en: string | null }) =>
    row.campaign_title_ar === null ? '—' : <LocalText ar={row.campaign_title_ar} en={row.campaign_title_en} locale={locale} />;
  const nothing = billing.invoices.length + billing.payments.length + billing.refunds.length === 0;
  return (
    <PanelShell context={context} panel="brand" current="billing">
      {header}
      <Stage compact titleAs="h2" title={t('refundable')}>
        <p>
          <Amount halalas={billing.refundable} simulated={simulated} size="stage" locale={locale} />
        </p>
        <p className="text-body max-w-[65ch] text-blue-on">{t('refundableNote')}</p>
        <dl className="text-small flex flex-wrap items-baseline gap-x-2 border-t border-blue-300 pt-4">
          <dt className="text-blue-on">{t('balance')}</dt>
          <dd>
            <Amount halalas={billing.balance} locale={locale} />
          </dd>
        </dl>
      </Stage>
      {nothing ? <EmptyState icon="receipt" title={t('empty')} body={t('emptyBody')} /> : null}
      {billing.invoices.length > 0 ? (
        <Card title={t('invoices')}>
          <DataTable
            caption={t('invoices')}
            rows={billing.invoices}
            rowKey={(row) => row.id}
            columns={[
              {
                key: 'number',
                header: t('columns.number'),
                cell: (row) => (
                  <Link href={`/brand/billing/${row.id}`} className={textLinkClass}>
                    <bdi dir="ltr">{row.number}</bdi>
                  </Link>
                ),
              },
              { key: 'kind', header: t('columns.kind'), cell: (row) => t(`kind.${row.kind}`) },
              { key: 'campaign', header: t('columns.campaign'), cell: campaignOf },
              { key: 'at', header: t('columns.at'), cell: (row) => formatDate(row.issued_at, locale) },
              { key: 'total', header: t('columns.total'), numeric: true, cell: (row) => <Amount halalas={row.total} simulated={row.is_simulated} locale={locale} /> },
            ]}
          />
        </Card>
      ) : null}
      {billing.payments.length > 0 ? (
        <Card title={t('payments')}>
          <DataTable
            caption={t('payments')}
            rows={billing.payments}
            rowKey={(row) => row.id}
            columns={[
              { key: 'campaign', header: t('columns.campaign'), cell: campaignOf },
              { key: 'status', header: t('columns.status'), cell: (row) => <StatusChip tone={paymentTone[row.status]}>{tr(row.status)}</StatusChip> },
              { key: 'at', header: t('columns.at'), cell: (row) => formatDate(row.created_at, locale) },
              { key: 'amount', header: t('columns.amount'), numeric: true, cell: (row) => <Amount halalas={row.amount} simulated={row.is_simulated} locale={locale} /> },
            ]}
          />
        </Card>
      ) : null}
      {billing.refunds.length > 0 ? (
        <Card title={t('refunds')}>
          <DataTable
            caption={t('refunds')}
            rows={billing.refunds}
            rowKey={(row) => row.id}
            columns={[
              { key: 'kind', header: t('columns.kind'), cell: (row) => t(`refundKind.${row.kind}`) },
              { key: 'status', header: t('columns.status'), cell: (row) => <StatusChip tone={refundTone[row.status]}>{tf(`status.${row.status}`)}</StatusChip> },
              { key: 'at', header: t('columns.at'), cell: (row) => formatDate(row.completed_at ?? row.created_at, locale) },
              { key: 'amount', header: t('columns.amount'), numeric: true, cell: (row) => <Amount halalas={row.amount} simulated={row.is_simulated} locale={locale} /> },
            ]}
          />
        </Card>
      ) : null}
    </PanelShell>
  );
}
