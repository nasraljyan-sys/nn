import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { upkeep } from '@/lib/campaigns/upkeep';
import { financeCounts, payoutMethodsQueue, refunds, withdrawalsQueue } from '@/lib/finance/data';
import { withdrawalShows } from '@/lib/finance/vocabulary';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { MethodItem } from '@/components/finance/method-item';
import { ReauthNote } from '@/components/finance/reauth-note';
import { RefundsView } from '@/components/finance/refunds-view';
import { WithdrawalItem } from '@/components/finance/withdrawal-item';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'withdrawals' }, ({ t }) => t('adminWithdrawals.title'));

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
  const tp = await getTranslations('panel');
  const waiting: Partial<Record<(typeof withdrawalShows)[number], number>> = counts;
  const label = (value: (typeof withdrawalShows)[number]) => {
    const count = waiting[value];
    return count ? t('counted', { name: t(`show.${value}`), count: formatCount(count) }) : t(`show.${value}`);
  };

  return (
    <PanelShell context={context} panel="admin" current="withdrawals">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage', { count: counts.open, shown: formatCount(counts.open) })}>
        <p className="text-body max-w-[65ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <ReauthNote next={`/admin/withdrawals${shown ? `?show=${shown}` : ''}`} />
      <FilterLinks label={t('filter')} pathname="/admin/withdrawals" param="show" current={shown} options={withdrawalShows.map((value) => ({ value: value === 'open' ? undefined : value, label: label(value) }))} />
      {list ? (
        list.rows.length > 0 ? (
          <ul aria-label={t(`show.${show}`)} className="flex min-w-0 flex-col gap-4">
            {list.rows.map((item) => (
              <WithdrawalItem key={item.withdrawal_id} item={item} locale={locale} />
            ))}
          </ul>
        ) : (
          <EmptyState icon="wallet" title={t(show === 'open' ? 'empty.open' : 'empty.other')} body={t('empty.body')} />
        )
      ) : null}
      {list ? <Pager pathname="/admin/withdrawals" query={{ show: shown }} page={page} hasPrevious={list.hasPrevious} hasNext={list.hasNext} /> : null}
      {methods ? (
        methods.length > 0 ? (
          <ul aria-label={t('show.methods')} className="flex min-w-0 flex-col gap-4">
            {methods.map((method) => (
              <MethodItem key={method.method_id} method={method} locale={locale} />
            ))}
          </ul>
        ) : (
          <EmptyState icon="check" title={t('methods.empty')} body={t('methods.emptyBody')} />
        )
      ) : null}
      {returns ? <RefundsView {...returns} locale={locale} /> : null}
    </PanelShell>
  );
}
