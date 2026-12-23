import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { invoice as loadInvoice } from '@/lib/finance/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { BackLink } from '@/components/campaigns/back-link';
import { InvoiceView } from '@/components/finance/invoice-view';
import { PrintButton } from '@/components/finance/print-button';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'ledger' }, async ({ t, params }) => {
  const invoice = isUuid(params.id) ? await loadInvoice(params.id) : null;
  return invoice === null ? null : t('billing.invoice.title', { number: invoice.number });
});

/** The same invoice for finance, reached from its campaign. */
export default async function InvoicePage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const context = await requireAgency(`/admin/invoices/${params.id}`, ['finance']);
  const invoice = isUuid(params.id) ? await loadInvoice(params.id) : null;
  if (!invoice) notFound();
  const t = await getTranslations('billing');
  return (
    <PanelShell context={context} panel="admin" current="ledger">
      <PageHeader
        title={t.rich('invoice.heading', { number: () => <bdi dir="ltr">{invoice.number}</bdi> })}
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            {invoice.campaign_id !== null ? <BackLink href={`/admin/campaigns/${invoice.campaign_id}#funding`} label={t('backToCampaign')} /> : null}
            <PrintButton label={t('invoice.print')} />
          </div>
        }
      />
      <InvoiceView invoice={invoice} locale={locale} />
    </PanelShell>
  );
}
