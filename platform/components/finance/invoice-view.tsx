import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Invoice } from '@/lib/finance/narrow';
import { formatDate, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { surfaceClass } from '@/components/ui/card';
import { Logo } from '@/components/ui/logo';

/**
 * One issued invoice or credit note, as it was issued: nothing in it is worked out again here.
 * A sheet that prints as it stands. `narrow` is for the sheet beside a list, where its number
 * is not already the page's title.
 */
export async function InvoiceView({ invoice, narrow = false, action, locale }: { invoice: Invoice; narrow?: boolean; /** At its foot, and not on paper. */ action?: ReactNode; locale: Locale }) {
  const t = await getTranslations('billing');
  const tc = await getTranslations('common');
  const tv = await getTranslations('campaigns.vatBase');
  const amount = (halalas: number) => <Amount halalas={halalas} locale={locale} />;
  const code = (value: string) => (
    <bdi dir="ltr" className="num">
      {value}
    </bdi>
  );
  const facts: { label: string; value: ReactNode }[] = [
    { label: t('invoice.to'), value: <LocalText ar={invoice.client_ar} en={invoice.client_en} locale={locale} /> },
    { label: t('invoice.date'), value: formatDate(invoice.issued_at, locale) },
  ];
  if (invoice.campaign_title_ar !== null && invoice.campaign_code !== null) {
    facts.push({
      label: t('invoice.campaign'),
      value: (
        <>
          <LocalText ar={invoice.campaign_title_ar} en={invoice.campaign_title_en} locale={locale} />
          <span className="text-label block font-normal text-muted">{code(invoice.campaign_code)}</span>
        </>
      ),
    });
  }
  if (invoice.cr_number) facts.push({ label: t('invoice.cr'), value: code(invoice.cr_number) });
  if (invoice.vat_number) facts.push({ label: t('invoice.vatNumber'), value: code(invoice.vat_number) });
  // No basis, no figure: a zero would read as "no VAT is due".
  const sum = (label: string, halalas: number | null) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
      <dt>{label}</dt>
      <dd>{halalas === null ? <span className="text-label text-muted">{tv('undecided')}</span> : amount(halalas)}</dd>
    </div>
  );
  return (
    <article className={`${surfaceClass} flex flex-col gap-5 p-4 md:p-5 print:gap-7 print:rounded-none print:p-0 print:ring-0 ${narrow ? '' : 'md:gap-7 md:p-7'}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line-soft pb-4">
        <Logo label={tc('brand')} />
        <div className="flex flex-col items-end text-end">
          <h2 className="t-h4">{t(`kind.${invoice.kind}`)}</h2>
          <p className={`text-label font-semibold text-muted ${narrow ? '' : 'hidden print:block'}`}>{code(invoice.number)}</p>
        </div>
      </div>
      <dl className={narrow ? 'text-small flex flex-col divide-y divide-line-soft' : 'text-small grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-14'}>
        {facts.map((fact) => (
          <div key={fact.label} className={narrow ? 'grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-5 py-2 first:pt-0 last:pb-0' : 'flex min-w-0 flex-col gap-0.5'}>
            <dt className="text-label text-muted">{fact.label}</dt>
            <dd className={`min-w-0 font-semibold [overflow-wrap:anywhere] ${narrow ? 'text-end' : ''}`}>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex min-w-0 flex-col">
        <h3 className="text-label border-b border-line pb-2 font-semibold text-muted">{t('invoice.lines')}</h3>
        <ul className="text-body flex min-w-0 flex-col divide-y divide-line-soft border-b border-line-soft">
          {invoice.lines.map((line, index) => (
            <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
              <LocalText ar={line.ar} en={line.en} locale={locale} />
              {amount(line.amount)}
            </li>
          ))}
        </ul>
        <dl className="text-small flex flex-col divide-y divide-line-soft">
          {sum(t('invoice.subtotal'), invoice.subtotal)}
          {sum(invoice.vat_rate !== null && invoice.vat_base !== null ? t('invoice.vatOf', { rate: formatPercent(invoice.vat_rate, locale), base: tv(invoice.vat_base) }) : t('invoice.vat'), invoice.vat_base === null && invoice.vat === 0 ? null : invoice.vat)}
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-ink! pt-3">
            <dt className="text-body font-bold">{t('invoice.total')}</dt>
            <dd>
              <Amount halalas={invoice.total} simulated={invoice.is_simulated} size={narrow ? 'strip' : 'key'} locale={locale} />
            </dd>
          </div>
        </dl>
      </div>
      <div className="text-label flex flex-col gap-1 text-muted">
        {invoice.is_simulated ? <p>{t('invoice.simulated')}</p> : null}
        {invoice.is_tax_invoice ? null : <p>{t('invoice.notTax')}</p>}
        {invoice.kind === 'credit_note' ? <p>{t('invoice.creditNote')}</p> : null}
      </div>
      {action ? <div className="print:hidden">{action}</div> : null}
    </article>
  );
}
