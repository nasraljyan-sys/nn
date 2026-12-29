import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { upkeep } from '@/lib/campaigns/upkeep';
import { financeCounts, payoutMethodsQueue, refunds, withdrawalsQueue } from '@/lib/finance/data';
import { withdrawalShows } from '@/lib/finance/vocabulary';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { MethodItem, methodGrid } from '@/components/finance/method-item';
import { QueueHead } from '@/components/finance/queue-parts';
import { ReauthNote } from '@/components/finance/reauth-note';
import { RefundsView } from '@/components/finance/refunds-view';
import { WithdrawalQueue } from '@/components/finance/withdrawal-queue';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'withdrawals' }, ({ t }) => t('adminWithdrawals.title'));

const methodColumns = ['clipper', 'holder', 'kind', 'added', 'next'] as const;

/** Money on its way out: withdrawals by two people, payout methods to verify and clients' refunds. All of it simulated (D7). */
export default async function AdminWithdrawalsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/withdrawals', ['finance']);
  await upkeep();
  const show = choiceParam(query('show') ?? undefined, withdrawalShows) ?? 'open';
  const shown = show === 'open' ? undefined : show;
  const page = pageParam(query('page') ?? undefined);
  const queue = show === 'open' || show === 'paid' || show === 'closed' ? show : null;
  const [counts, list, methods, returns] = await Promise.all([
    financeCounts(),
    queue ? withdrawalsQueue({ show: queue, page }) : null,
    show === 'methods' ? payoutMethodsQueue() : null,
    show === 'refunds' ? refunds() : null,
  ]);
  const t = await getTranslations('adminWithdrawals');
  const waiting: Partial<Record<(typeof withdrawalShows)[number], number>> = counts;

  return (
    <PanelShell context={context} panel="admin" current="withdrawals">
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <FilterLinks label={t('filter')} pathname="/admin/withdrawals" param="show" current={shown} options={withdrawalShows.map((value) => ({ value: value === 'open' ? undefined : value, label: t(`show.${value}`), count: waiting[value] || undefined }))} />
        <ReauthNote next={`/admin/withdrawals${shown ? `?show=${shown}` : ''}`} />
      </div>
      {queue && list ? (
        list.rows.length > 0 ? (
          <WithdrawalQueue show={queue} rows={list.rows} whole={!list.hasPrevious && !list.hasNext} locale={locale} />
        ) : (
          <EmptyState icon="wallet" title={t(show === 'open' ? 'empty.open' : 'empty.other')} body={t('empty.body')} />
        )
      ) : null}
      {list ? <Pager pathname="/admin/withdrawals" query={{ show: shown }} page={page} hasPrevious={list.hasPrevious} hasNext={list.hasNext} /> : null}
      {methods ? (
        methods.length > 0 ? (
          <div className={surfaceClass}>
            <QueueHead className={methodGrid} names={methodColumns.map((name) => t(`methods.columns.${name}`))} />
            <ul aria-label={t('show.methods')} className="flex min-w-0 flex-col">
              {methods.map((method) => (
                <MethodItem key={method.method_id} method={method} locale={locale} />
              ))}
            </ul>
          </div>
        ) : (
          <EmptyState icon="check" title={t('methods.empty')} body={t('methods.emptyBody')} />
        )
      ) : null}
      {returns ? <RefundsView {...returns} locale={locale} /> : null}
    </PanelShell>
  );
}
