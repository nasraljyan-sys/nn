import { randomUUID } from 'node:crypto';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignName } from '@/lib/campaigns/data';
import { upkeep } from '@/lib/campaigns/upkeep';
import { dayStartIso, isDay, todayInRiyadh } from '@/lib/dates';
import { reconcileAction } from '@/lib/finance/actions';
import { adjustableAccounts, LEDGER_PAGE, ledgerEntries, ledgerOverview } from '@/lib/finance/data';
import { accountKinds, notedKinds, txnKinds } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatAmount, formatCount } from '@/lib/money';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, isUuid, pageParam } from '@/lib/validation/campaigns';
import { dayAfterIso } from '@/lib/validation/finance';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { DayField } from '@/components/campaigns/day-field';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { Fold } from '@/components/campaigns/fold';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { AdjustForm } from '@/components/finance/adjust-form';
import { ReauthNote } from '@/components/finance/reauth-note';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { EmptyState } from '@/components/ui/empty-state';
import { SelectField } from '@/components/ui/field';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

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
  const tp = await getTranslations('panel');
  const filter = { kind, campaign, from, to };
  const filtered = Object.values(filter).some((value) => value !== undefined);
  const { last_run: run, is_simulated: simulated } = overview;
  const today = todayInRiyadh();

  return (
    <PanelShell context={context} panel="admin" current="ledger">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} chip={simulated ? <SimulatedChip /> : undefined} />
      <Stage compact titleAs="h2" title={t(run === null ? 'check.never' : run.ok ? 'check.ok' : 'check.wrong', { count: run?.problems.length ?? 0, shown: formatCount(run?.problems.length ?? 0) })}>
        <p className="text-body max-w-[65ch] text-blue-on">{run === null ? t('check.what') : t('check.at', { when: formatDateTime(run.at, locale) })}</p>
      </Stage>
      <Card title={t('check.title')} lead={t('check.what')}>
        {run && run.problems.length > 0 ? (
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {run.problems.map((problem, index) => (
              <li key={`${problem.problem}-${problem.ref ?? index}`} className="text-small flex min-w-0 flex-col gap-1 py-3 first:pt-0">
                <p className="font-semibold">{t(`problems.${problem.problem}`)}</p>
                <p>
                  {t('check.figures', { expected: formatAmount(problem.expected), actual: formatAmount(problem.actual) })}
                </p>
                {problem.ref ? (
                  <bdi dir="ltr" className="text-label text-muted [overflow-wrap:anywhere]">
                    {problem.ref}
                  </bdi>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        <CommandButton action={reconcileAction} hidden={{}} label={t('check.run')} pending={t('check.running')} variant="secondary" />
      </Card>
      <Card title={t('balances')} lead={t('balancesLead')}>
        <DefinitionList columns={2} items={accountKinds.map((account) => ({ label: t(`accounts.${account}`), value: <Amount halalas={overview.balances[account]} locale={locale} /> }))} />
      </Card>
      <Card title={t('entries')} lead={t('count', { count: entries.total, shown: formatCount(entries.total) })}>
        {/* A plain GET form: a filtered ledger keeps its address. */}
        <form method="get" className="flex min-w-0 flex-col gap-4">
          {campaign ? <input type="hidden" name="campaign" value={campaign} /> : null}
          <div className="grid gap-4 md:grid-cols-3">
            <SelectField name="kind" label={t('filter.kind')} placeholder={t('filter.all')} defaultValue={kind ?? ''} options={txnKinds.map((value) => ({ value, label: t(`kinds.${value}`) }))} />
            <DayField name="from" label={t('filter.from')} defaultValue={from} />
            <DayField name="to" label={t('filter.to')} defaultValue={to} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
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
        {name ? (
          <p className="text-small">
            {t('only')}{' '}
            <strong>
              <LocalText ar={name.ar} en={name.en} locale={locale} />
            </strong>
          </p>
        ) : null}
        {entries.rows.length > 0 ? (
          <ol className="flex min-w-0 flex-col divide-y divide-line-soft border-t border-line-soft">
            {entries.rows.map((txn) => (
              <li key={txn.txn_id} className="flex min-w-0 flex-col gap-2 py-4 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-body font-semibold">{t(`kinds.${txn.kind}`)}</h3>
                  <Amount halalas={txn.amount} simulated={txn.is_simulated} locale={locale} />
                </div>
                <p className="text-small flex flex-wrap items-center gap-x-4 text-muted">
                  <time dateTime={txn.created_at}>{formatDateTime(txn.created_at, locale)}</time>
                  <bdi>{txn.actor_name ?? t('system')}</bdi>
                  {txn.campaign_id && txn.campaign_code ? (
                    <Link href={`/admin/campaigns/${txn.campaign_id}`} className={textLinkClass}>
                      <bdi dir="ltr" className="num">
                        {txn.campaign_code}
                      </bdi>
                    </Link>
                  ) : null}
                </p>
                {txn.memo && notedKinds.includes(txn.kind) ? (
                  <div className="text-small">
                    <FreeText text={txn.memo} />
                  </div>
                ) : null}
                <Fold summary={t('sides')}>
                  <ul className="text-small flex min-w-0 flex-col gap-2">
                    {txn.entries.map((entry, index) => (
                      <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span>
                          <span className="font-semibold">{t(entry.direction)}</span> {t(`accounts.${entry.account}`)}
                          {entry.owner_ar ? (
                            <>
                              {' · '}
                              <LocalText ar={entry.owner_ar} en={entry.owner_en} locale={locale} />
                            </>
                          ) : null}
                        </span>
                        <Amount halalas={entry.amount} locale={locale} />
                      </li>
                    ))}
                  </ul>
                </Fold>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState icon="search" title={t('empty')} body={t(filtered || page > 1 ? 'emptyFiltered' : 'emptyBody')} />
        )}
        <Pager pathname="/admin/ledger" query={filter} page={page} hasPrevious={page > 1} hasNext={page * LEDGER_PAGE < entries.total} />
      </Card>
      <section id="export" className="scroll-mt-24">
      <Card title={t('export.title')} lead={t('export.lead')}>
        {query('export') === 'refused' ? <Alert tone="no">{t('export.refused')}</Alert> : null}
        {/* A plain form: the answer is a file, and each one is written in the audit log. */}
        <form method="get" action="/api/v1/exports/ledger.csv" className="flex min-w-0 flex-col gap-4">
          <input type="hidden" name="l" value={locale} />
          <div className="grid gap-4 md:grid-cols-2">
            <DayField id="export-from" name="from" label={t('filter.from')} defaultValue={from ?? `${today.slice(0, 8)}01`} required />
            <DayField id="export-to" name="to" label={t('filter.to')} defaultValue={to ?? today} required />
          </div>
          <div>
            <Button type="submit" variant="secondary">
              {t('export.download')}
            </Button>
          </div>
        </form>
      </Card>
      </section>
      {owner && accounts.length > 0 ? (
        <Card title={t('adjust.title')} lead={t('adjust.lead')}>
          <ReauthNote next="/admin/ledger" />
          <Fold summary={t('adjust.open')}>
            <AdjustForm
              transactions={overview.transactions}
              freshKey={randomUUID()}
              accounts={accounts.map((account) => ({
                value: account.account_id,
                label: [t(`accounts.${account.kind}`), account.owner_ar ? namedIn(locale, { ar: account.owner_ar, en: account.owner_en }) : null, formatAmount(account.balance)].filter(Boolean).join(' · '),
              }))}
            />
          </Fold>
        </Card>
      ) : null}
    </PanelShell>
  );
}
