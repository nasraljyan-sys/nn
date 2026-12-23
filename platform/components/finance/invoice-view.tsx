import { getTranslations } from 'next-intl/server';
import type { Invoice } from '@/lib/finance/narrow';
import { formatDate, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { LocalText } from '@/components/campaigns/long-text';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { Logo } from '@/components/ui/logo';
import { Stage } from '@/components/ui/stage';

/** One issued invoice or credit note, as it was issued: nothing in it is worked out again here. */
export async function InvoiceView({ invoice, locale }: { invoice: Invoice; locale: Locale }) {
  const t = await getTranslations('billing');
  const tc = await getTranslations('common');
  const tv = await getTranslations('campaigns.vatBase');
  const amount = (halalas: number) => <Amount halalas={halalas} locale={locale} />;
  const code = (value: string) => (
    <bdi dir="ltr" className="num">
      {value}
    </bdi>
  );
  const facts: Definition[] = [
    { label: t('invoice.to'), value: <LocalText ar={invoice.client_ar} en={invoice.client_en} locale={locale} /> },
    { label: t('invoice.date'), value: formatDate(invoice.issued_at, locale) },
  ];
  if (invoice.cr_number) facts.push({ label: t('invoice.cr'), value: code(invoice.cr_number) });
  if (invoice.vat_number) facts.push({ label: t('invoice.vatNumber'), value: code(invoice.vat_number) });
  if (invoice.campaign_title_ar !== null && invoice.campaign_code !== null) {
    facts.push({ label: t('invoice.campaign'), value: <LocalText ar={invoice.campaign_title_ar} en={invoice.campaign_title_en} locale={locale} />, note: code(invoice.campaign_code) });
  }
  // No basis, no figure: a zero would read as "no VAT is due".
  const sum = (label: string, halalas: number | null, strong = false) => (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-4 ${strong ? 'text-body border-t border-line pt-3 font-bold' : ''}`}>
      <dt>{label}</dt>
      <dd>{halalas === null ? <span className="text-muted">{tv('undecided')}</span> : amount(halalas)}</dd>
    </div>
  );
  return (
    <>
      <Stage compact titleAs="h2" title={t(`kind.${invoice.kind}`)}>
        <p>
          <Amount halalas={invoice.total} simulated={invoice.is_simulated} size="stage" locale={locale} />
        </p>
      </Stage>
      {invoice.is_simulated ? <Alert tone="info">{t('invoice.simulated')}</Alert> : null}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Logo label={tc('brand')} />
          {invoice.is_simulated ? <SimulatedChip /> : null}
        </div>
        <DefinitionList columns={2} items={facts} />
        <div className="flex min-w-0 flex-col gap-3 border-t border-line-soft pt-4">
          <h2 className="text-body font-bold">{t('invoice.lines')}</h2>
          <ul className="text-body flex min-w-0 flex-col gap-3">
            {invoice.lines.map((line, index) => (
              <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <LocalText ar={line.ar} en={line.en} locale={locale} />
                {amount(line.amount)}
              </li>
            ))}
          </ul>
          <dl className="text-small flex flex-col gap-3 border-t border-line-soft pt-3">
            {sum(t('invoice.subtotal'), invoice.subtotal)}
            {sum(invoice.vat_rate !== null && invoice.vat_base !== null ? t('invoice.vatOf', { rate: formatPercent(invoice.vat_rate, locale), base: tv(invoice.vat_base) }) : t('invoice.vat'), invoice.vat_base === null && invoice.vat === 0 ? null : invoice.vat)}
            {sum(t('invoice.total'), invoice.total, true)}
          </dl>
        </div>
        {invoice.is_tax_invoice ? null : <p className="text-small text-muted">{t('invoice.notTax')}</p>}
        {invoice.kind === 'credit_note' ? <p className="text-small text-muted">{t('invoice.creditNote')}</p> : null}
      </Card>
    </>
  );
}
