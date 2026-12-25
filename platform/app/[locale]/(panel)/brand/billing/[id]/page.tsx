import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clientBilling, invoice as loadInvoice } from '@/lib/finance/data';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { BackLink } from '@/components/campaigns/back-link';
import { LocalText } from '@/components/campaigns/long-text';
import { InvoiceView } from '@/components/finance/invoice-view';
import { PrintButton } from '@/components/finance/print-button';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'brand', section: 'billing' }, async ({ t, params }) => {
  const invoice = isUuid(params.id) ? await loadInvoice(params.id) : null;
  return invoice === null ? null : t('billing.invoice.title', { number: invoice.number });
});

/** One invoice of the client's, printable from the browser, with their others beside it. */
export default async function InvoicePage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const { context, brand } = await requireBrand(`/brand/billing/${params.id}`, 'view_billing');
  const invoice = isUuid(params.id) ? await loadInvoice(params.id) : null;
  if (!invoice) notFound();
  const others = (await clientBilling(brand.org_id))?.invoices ?? [];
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
      <div className={others.length > 1 ? 'grid min-w-0 items-start gap-6 desk:grid-cols-[minmax(0,1fr)_248px] print:block' : 'max-w-4xl'}>
        <InvoiceView invoice={invoice} locale={locale} />
        {others.length > 1 ? (
          <nav aria-label={t('invoices')} className="max-desk:hidden print:hidden">
            <h2 className="text-label mb-1.5 px-2.5 font-semibold text-muted">{t('invoices')}</h2>
            <ul className="flex flex-col gap-0.5">
              {others.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`/brand/billing/${row.id}`}
                    aria-current={row.id === invoice.id ? 'page' : undefined}
                    className="group flex flex-col rounded-control px-2.5 py-2 transition-colors duration-100 hover:bg-line-soft aria-[current=page]:bg-blue-100"
                  >
                    <span className="text-small flex items-baseline justify-between gap-3 font-semibold group-aria-[current=page]:text-blue-700">
                      {row.campaign_title_ar === null ? t(`kind.${row.kind}`) : <LocalText ar={row.campaign_title_ar} en={row.campaign_title_en} locale={locale} />}
                    </span>
                    <span className="text-micro text-muted">
                      {t(`kind.${row.kind}`)} · <bdi dir="ltr">{row.number}</bdi>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </PanelShell>
  );
}
