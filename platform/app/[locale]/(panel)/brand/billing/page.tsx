import { getTranslations } from 'next-intl/server';
import { brandCan } from '@/lib/auth/permissions';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clientBilling, invoice as loadInvoice } from '@/lib/finance/data';
import { refundTone } from '@/lib/finance/vocabulary';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { brandPerformance } from '@/lib/results/data';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { InvoiceView } from '@/components/finance/invoice-view';
import { MoneyRows } from '@/components/finance/money-rows';
import { BudgetBar } from '@/components/ui/budget-bar';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'billing' }, ({ t }) => t('billing.title'));

const paymentTone: Record<'pending' | 'confirmed' | 'failed', ChipTone> = { pending: 'wait', confirmed: 'ok', failed: 'mute' };

/** The client's money with the agency: what stands to their credit, where their budgets stand, then their documents, payments and refunds, the latest document open beside them. */
export default async function BillingPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/billing');
  const t = await getTranslations('billing');
  const tr = await getTranslations('campaigns.record');
  const tf = await getTranslations('adminWithdrawals.refunds');
  const tc = await getTranslations('common');
  const ts = await getTranslations('results.strip');
  const header = <PageHeader title={t('title')} lead={t('lead')} />;
  const billing = brandCan(brand, 'view_billing') ? await clientBilling(brand.org_id) : null;
  if (!billing) {
    return (
      <PanelShell context={context} panel="brand" current="billing">
        {header}
        <EmptyState icon="lock" title={t('noAccess')} body={t('noAccessBody')} />
      </PanelShell>
    );
  }
  const latest = billing.invoices[0];
  const [performance, open] = await Promise.all([brandPerformance(brand.org_id), latest ? loadInvoice(latest.id) : null]);
  const ran = performance !== null && performance.campaigns > 0 ? performance : null;
  const campaignOf = (row: { campaign_title_ar: string | null; campaign_title_en: string | null }) =>
    row.campaign_title_ar === null ? '—' : <LocalText ar={row.campaign_title_ar} en={row.campaign_title_en} locale={locale} />;
  const nothing = billing.invoices.length + billing.payments.length + billing.refunds.length === 0;
  const figure = (label: string, halalas: number, swatch?: string) => (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-micro flex items-center gap-1.5 text-muted">
        {swatch ? <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${swatch}`} /> : null}
        {label}
      </dt>
      <dd>
        <Amount halalas={halalas} size="strip" locale={locale} />
      </dd>
    </div>
  );
  return (
    <PanelShell context={context} panel="brand" current="billing">
      {header}
      <section aria-labelledby="refundable" className="grid min-w-0 items-start gap-x-10 gap-y-4 border-y border-line py-4 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div className="flex min-w-0 flex-col">
          <h2 id="refundable" className="text-label font-semibold text-muted">
            {t('refundable')}
          </h2>
          <Amount halalas={billing.refundable} simulated={billing.is_simulated} size="stage" locale={locale} />
          <p className="text-label mt-1 max-w-[56ch] text-muted">{t('refundableNote')}</p>
          <dl className="text-label mt-2 flex flex-wrap items-baseline gap-x-2">
            <dt className="text-muted">{t('balance')}</dt>
            <dd>
              <Amount halalas={billing.balance} locale={locale} />
            </dd>
          </dl>
        </div>
        {ran ? (
          <div className="flex min-w-0 flex-col gap-3 max-desk:border-t max-desk:border-line-soft max-desk:pt-4 desk:border-s desk:border-line desk:ps-10">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:justify-between">
              {figure(ts('budget'), ran.budget)}
              {figure(tc('budget.spent'), ran.spent, 'bg-blue-600')}
              {figure(tc('budget.reserved'), ran.reserved, 'bg-blue-300')}
              {figure(tc('budget.remaining'), ran.remaining, 'bg-line ring-1 ring-muted/30 ring-inset')}
            </dl>
            <BudgetBar compact spent={ran.spent} reserved={ran.reserved} total={ran.budget} currency={tc('currency')} labels={{ spent: tc('budget.spent'), reserved: tc('budget.reserved'), remaining: tc('budget.remaining') }} />
          </div>
        ) : null}
      </section>
      {nothing ? <EmptyState icon="receipt" title={t('empty')} body={t('emptyBody')} /> : null}
      <div className={open ? 'grid min-w-0 items-start gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_364px]' : 'contents'}>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          {billing.invoices.length > 0 ? (
            <MoneyRows
              title={t('invoices')}
              headers={{ name: t('columns.number'), cells: [t('columns.kind'), t('columns.campaign')], at: t('columns.at'), amount: t('columns.total') }}
              rows={billing.invoices.map((row) => ({
                id: row.id,
                name: (
                  <Link href={`/brand/billing/${row.id}`} className="-my-2 inline-flex min-h-11 items-center text-blue-700 underline-offset-4 hover:underline md:min-h-9">
                    <bdi dir="ltr" className="num">
                      {row.number}
                    </bdi>
                  </Link>
                ),
                cells: [t(`kind.${row.kind}`), campaignOf(row)],
                at: row.issued_at,
                amount: row.total,
                simulated: row.is_simulated,
              }))}
              locale={locale}
            />
          ) : null}
          {billing.payments.length > 0 ? (
            <MoneyRows
              title={t('payments')}
              headers={{ name: t('columns.campaign'), cells: [t('columns.status')], at: t('columns.at'), amount: t('columns.amount') }}
              rows={billing.payments.map((row) => ({
                id: row.id,
                name: campaignOf(row),
                cells: [
                  <StatusChip key="status" tone={paymentTone[row.status]}>
                    {tr(row.status)}
                  </StatusChip>,
                ],
                at: row.created_at,
                amount: row.amount,
                simulated: row.is_simulated,
              }))}
              locale={locale}
            />
          ) : null}
          {billing.refunds.length > 0 ? (
            <MoneyRows
              title={t('refunds')}
              headers={{ name: t('columns.kind'), cells: [t('columns.status')], at: t('columns.at'), amount: t('columns.amount') }}
              rows={billing.refunds.map((row) => ({
                id: row.id,
                name: t(`refundKind.${row.kind}`),
                cells: [
                  <StatusChip key="status" tone={refundTone[row.status]}>
                    {tf(`status.${row.status}`)}
                  </StatusChip>,
                ],
                at: row.completed_at ?? row.created_at,
                amount: row.amount,
                simulated: row.is_simulated,
              }))}
              locale={locale}
            />
          ) : null}
        </div>
        {open ? (
          <div className="min-w-0 max-desk:hidden">
            <InvoiceView
              narrow
              invoice={open}
              action={
                <Link href={`/brand/billing/${open.id}`} className={buttonClass('secondary', 'w-full')}>
                  {t('openToPrint')}
                </Link>
              }
              locale={locale}
            />
          </div>
        ) : null}
      </div>
    </PanelShell>
  );
}
