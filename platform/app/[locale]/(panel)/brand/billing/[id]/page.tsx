import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { invoice as loadInvoice } from '@/lib/finance/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { BackLink } from '@/components/campaigns/back-link';
import { InvoiceView } from '@/components/finance/invoice-view';
import { PrintButton } from '@/components/finance/print-button';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'brand', section: 'billing' }, async ({ t, params }) => {
  const invoice = isUuid(params.id) ? await loadInvoice(params.id) : null;
  return invoice === null ? null : t('billing.invoice.title', { number: invoice.number });
});

/** One invoice of the client's, printable from the browser. */
export default async function InvoicePage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const { context } = await requireBrand(`/brand/billing/${params.id}`, 'view_billing');
  const invoice = isUuid(params.id) ? await loadInvoice(params.id) : null;
  if (!invoice) notFound();
  const t = await getTranslations('billing');
  return (
    <PanelShell context={context} panel="brand" current="billing">
      <PageHeader
        title={t.rich('invoice.heading', { number: () => <bdi dir="ltr">{invoice.number}</bdi> })}
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            <BackLink href="/brand/billing" label={t('back')} />
            <PrintButton label={t('invoice.print')} />
          </div>
        }
      />
      <InvoiceView invoice={invoice} locale={locale} />
    </PanelShell>
  );
}
