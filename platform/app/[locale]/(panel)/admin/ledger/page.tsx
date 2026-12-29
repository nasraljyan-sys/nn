import { randomUUID } from 'node:crypto';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignName } from '@/lib/campaigns/data';
import { upkeep } from '@/lib/campaigns/upkeep';
import { dayStartIso, isDay, todayInRiyadh } from '@/lib/dates';
import { adjustableAccounts, LEDGER_PAGE, ledgerEntries, ledgerOverview } from '@/lib/finance/data';
import { txnKinds } from '@/lib/finance/vocabulary';
import { Link } from '@/lib/i18n/navigation';
import { formatAmount, formatCount } from '@/lib/money';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, isUuid, pageParam } from '@/lib/validation/campaigns';
import { dayAfterIso } from '@/lib/validation/finance';
import { Fold } from '@/components/campaigns/fold';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { AdjustForm } from '@/components/finance/adjust-form';
import { BalancesCard } from '@/components/finance/balances-card';
import { entryGrid, LedgerEntry } from '@/components/finance/ledger-entry';
import { ReauthNote } from '@/components/finance/reauth-note';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, surfaceClass } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, SelectField } from '@/components/ui/field';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'ledger' }, ({ t }) => t('adminLedger.title'));

/** Every movement of money with its two sides (BR §6). Read only: a mistake is answered by an opposite entry, never an edit. */
export default async function LedgerPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/ledger', ['finance']);
  await upkeep();
  const kind = choiceParam(query('kind') ?? undefined, txnKinds);
  const wanted = query('campaign');
  const campaign = wanted && isUuid(wanted) ? wanted : undefined;
  const dayOf = (name: string) => {
    const value = query(name);
    return isDay(value) ? value : undefined;
  };
  const [from, to] = [dayOf('from'), dayOf('to')];
  const page = pageParam(query('page') ?? undefined);
  const owner = context.agency_roles.includes('agency_owner');
  const [overview, entries, name, accounts] = await Promise.all([
    ledgerOverview(),
    ledgerEntries({ kind, campaign, from: from && dayStartIso(from), to: to && dayAfterIso(to), page }),
    campaign ? campaignName(campaign) : null,
    owner ? adjustableAccounts() : [],
  ]);
  if (!overview) throw new Error('ledger_overview() did not answer finance');
  const t = await getTranslations('adminLedger');
  const td = await getTranslations('campaignParts.day');
  const filter = { kind, campaign, from, to };
  const filtered = Object.values(filter).some((value) => value !== undefined);
  const simulated = overview.is_simulated;
  const today = todayInRiyadh();

  return (
    <PanelShell context={context} panel="admin" current="ledger">
      <PageHeader title={t('title')} lead={t('lead')} chip={simulated ? <SimulatedChip /> : undefined} />
      <div className="grid min-w-0 items-start gap-4 md:gap-5 desk:grid-cols-[372px_minmax(0,1fr)] desk:grid-rows-[auto_1fr]">
        <BalancesCard overview={overview} locale={locale} />
        <section aria-label={t('entries')} className="flex min-w-0 flex-col gap-3 desk:col-start-2 desk:row-span-2 desk:row-start-1">
          {/* A plain GET form: a filtered ledger keeps its address. */}
          <form method="get" className="grid min-w-0 grid-cols-2 items-end gap-3 md:flex">
            {campaign ? <input type="hidden" name="campaign" value={campaign} /> : null}
            <SelectField name="kind" label={t('filter.kind')} placeholder={t('filter.all')} defaultValue={kind ?? ''} options={txnKinds.map((value) => ({ value, label: t(`kinds.${value}`) }))} className="col-span-2 min-w-0 md:flex-1" />
            <Field type="date" name="from" label={t('filter.from')} defaultValue={from} className="min-w-0" />
            <Field type="date" name="to" label={t('filter.to')} defaultValue={to} className="min-w-0" />
            <div className="col-span-2 flex items-center gap-1 max-md:*:flex-1">
              <Button type="submit" variant="secondary">
                {t('filter.apply')}
              </Button>
              {filtered ? (
                <Link href="/admin/ledger" className={buttonClass('text')}>
                  {t('filter.clear')}
                </Link>
              ) : null}
            </div>
          </form>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="t-h4">{name ? t.rich('entriesOf', { campaign: () => <LocalText ar={name.ar} en={name.en} locale={locale} /> }) : t('entries')}</h2>
            <p className="text-label text-muted">
              {t('count', { count: entries.total, shown: formatCount(entries.total) })} · {td('riyadh')}
            </p>
          </div>
          {entries.rows.length > 0 ? (
            <div className={`${surfaceClass} overflow-hidden`}>
              <div aria-hidden="true" className={`text-micro hidden border-b border-line px-5 py-2.5 font-medium text-muted md:grid ${entryGrid}`}>
                {(['date', 'movement', 'debit', 'credit'] as const).map((column) => (
                  <span key={column}>{column === 'debit' || column === 'credit' ? t(column) : t(`columns.${column}`)}</span>
                ))}
                <span dir="ltr" className="text-end">
                  {t('columns.amount')}
                </span>
              </div>
              <ol className="flex min-w-0 flex-col">
                {entries.rows.map((txn) => (
                  <LedgerEntry key={txn.txn_id} txn={txn} simulated={simulated} locale={locale} />
                ))}
              </ol>
            </div>
          ) : (
            <EmptyState level={3} icon="search" title={t('empty')} body={t(filtered || page > 1 ? 'emptyFiltered' : 'emptyBody')} />
          )}
          <Pager pathname="/admin/ledger" query={filter} page={page} hasPrevious={page > 1} hasNext={page * LEDGER_PAGE < entries.total} />
        </section>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5 desk:col-start-1 desk:row-start-2">
          <section id="export" className="scroll-mt-24">
            <Card title={t('export.title')} lead={t('export.lead')}>
              {query('export') === 'refused' ? <Alert tone="no">{t('export.refused')}</Alert> : null}
              {/* A plain form: the answer is a file, and each one is written in the audit log. */}
              <form method="get" action="/api/v1/exports/ledger.csv" className="grid min-w-0 grid-cols-2 gap-3">
                <input type="hidden" name="l" value={locale} />
                <Field id="export-from" type="date" name="from" label={t('filter.from')} defaultValue={from ?? `${today.slice(0, 8)}01`} required className="min-w-0" />
                <Field id="export-to" type="date" name="to" label={t('filter.to')} defaultValue={to ?? today} required className="min-w-0" />
                <Button type="submit" variant="secondary" className="col-span-2">
                  <Icon name="download" />
                  {t('export.download')}
                </Button>
              </form>
            </Card>
          </section>
          {owner && accounts.length > 0 ? (
            <Card title={t('adjust.title')} lead={t('adjust.lead')}>
              <Fold summary={t('adjust.open')}>
                <div className="flex min-w-0 flex-col gap-4">
                  <ReauthNote next="/admin/ledger" />
                  <AdjustForm
                    transactions={overview.transactions}
                    freshKey={randomUUID()}
                    accounts={accounts.map((account) => ({
                      value: account.account_id,
                      label: [t(`accounts.${account.kind}`), account.owner_ar ? namedIn(locale, { ar: account.owner_ar, en: account.owner_en }) : null, formatAmount(account.balance)].filter(Boolean).join(' · '),
                    }))}
                  />
                </div>
              </Fold>
            </Card>
          ) : null}
        </div>
      </div>
    </PanelShell>
  );
}
