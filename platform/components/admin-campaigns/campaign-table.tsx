import { getTranslations } from 'next-intl/server';
import type { RunningCampaign } from '@/lib/administration/narrow';
import type { CampaignListItem } from '@/lib/campaigns/types';
import { formatDate, formatPercent } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount } from '@/lib/money';
import { usedPercent } from '@/components/admin-ops/running-budgets';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { Period } from '@/components/campaigns/period';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { BudgetBar } from '@/components/ui/budget-bar';
import { DemoChip, SimulatedChip } from '@/components/ui/chips';
import { StatusChip } from '@/components/ui/status-chip';

/**
 * Every client's campaigns, for the agency. A campaign that runs shows how much of its budget is
 * spent or held; the figures are those of the agency's overview, which knows the running ones only.
 */
export async function CampaignTable({ rows, running, locale }: { rows: CampaignListItem[]; running: RunningCampaign[]; locale: Locale }) {
  const t = await getTranslations('adminCampaigns.list');
  const moneyOf = new Map(running.map((campaign) => [campaign.id, campaign]));
  const simulated = rows.some((row) => moneyOf.get(row.id)?.is_simulated);

  /** The budget as it stands: what the client asked for, until the agency sets its own figure, fixed at approval. */
  const budgetOf = (row: CampaignListItem) => {
    if (row.rewards_budget === null) return { halalas: row.requested_budget, label: t('budgetRequested') };
    return { halalas: row.rewards_budget, label: t(row.status === 'draft' || row.status === 'in_review' ? 'budgetProposed' : 'budgetAgreed') };
  };
  const budget = (row: CampaignListItem) => {
    const { halalas, label } = budgetOf(row);
    return (
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 desk:flex-col desk:items-start">
        <Amount halalas={halalas} locale={locale} />
        {halalas === null ? null : <span className="text-micro text-muted">{label}</span>}
      </span>
    );
  };
  const title = (row: CampaignListItem) => (
    <Link href={`/admin/campaigns/${row.id}`} className="text-body inline-flex min-h-11 items-center font-semibold underline-offset-4 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline desk:min-h-0 desk:py-0.5">
      <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />
    </Link>
  );
  const client = (row: CampaignListItem) => (
    <span className="text-label flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-muted">
      <span className="[overflow-wrap:anywhere]">
        <LocalText ar={row.client_name_ar} en={row.client_name_en} locale={locale} />
      </span>
      <span dir="ltr" className="num text-micro whitespace-nowrap">
        {row.code}
      </span>
      {row.is_demo ? <DemoChip /> : null}
    </span>
  );
  const status = (row: CampaignListItem) => (
    <span className="flex flex-col items-start gap-1">
      <CampaignStatusChip status={row.status} />
      {row.pause_requested_at !== null ? <StatusChip tone="wait">{t('pauseRequested')}</StatusChip> : null}
    </span>
  );
  /** Null for a campaign whose spending this list does not know. */
  const used = (row: CampaignListItem) => {
    const money = moneyOf.get(row.id);
    if (!money) return null;
    const percent = formatPercent(usedPercent(money), locale);
    return (
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="min-w-0 flex-1 desk:w-28 desk:flex-none">
            <BudgetBar compact spent={money.spent} reserved={money.reserved} total={money.budget} currency="" labels={{ spent: '', reserved: '', remaining: '' }} />
          </span>
          <span className="num text-[15px] font-extrabold" role="img" aria-label={t('usedShare', { percent })}>
            {percent}
          </span>
        </span>
        <span className="text-micro flex flex-wrap items-center justify-between gap-2 text-muted">
          <span>{t.rich('left', { amount: () => <span className="num text-[13px] font-bold text-ink">{formatAmount(money.remaining)}</span> })}</span>
          {money.is_simulated ? (
            <span className="desk:hidden">
              <SimulatedChip />
            </span>
          ) : null}
        </span>
      </span>
    );
  };
  const noUse = (
    <span className="text-muted">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{t('noUse')}</span>
    </span>
  );
  const days = (row: CampaignListItem) =>
    row.starts_at !== null && row.ends_at !== null ? <Period start={row.starts_at} end={row.ends_at} locale={locale} /> : <span className="text-muted">{t('noDays')}</span>;

  const head = 'text-micro px-3 py-2.5 text-start font-medium whitespace-nowrap text-muted first:ps-5 last:pe-5';
  const cell = 'px-3 py-3 text-start align-middle font-normal first:ps-5 last:pe-5';
  return (
    <>
      <table className="text-small hidden w-full border-collapse desk:table">
        <caption className="sr-only">{t('caption')}</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={head}>{t('campaign')}</th>
            <th scope="col" className={head}>{t('status')}</th>
            <th scope="col" className={head}>{t('budget')}</th>
            <th scope="col" className={head}>
              <span className="inline-flex items-center gap-2">
                {t('used')}
                {simulated ? <SimulatedChip /> : null}
              </span>
            </th>
            <th scope="col" className={head}>{t('days')}</th>
            <th scope="col" className={head}>{t('changed')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line-soft transition-colors duration-100 last:border-0 hover:bg-paper">
              <th scope="row" className={`${cell} min-w-56`}>
                <span className="flex min-w-0 flex-col items-start">
                  {title(row)}
                  {client(row)}
                </span>
              </th>
              <td className={cell}>{status(row)}</td>
              <td className={cell}>{budget(row)}</td>
              <td className={cell}>{used(row) ?? noUse}</td>
              <td className={`${cell} text-label`}>{days(row)}</td>
              <td className={`${cell} text-label whitespace-nowrap text-muted`}>{formatDate(row.updated_at, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* On narrower screens each campaign is a block: who, where it stands, its budget, its days. */}
      <ul aria-label={t('caption')} className="flex flex-col divide-y divide-line-soft desk:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex min-w-0 flex-col gap-2 px-4 pt-1.5 pb-3.5 md:px-5">
            <div className="flex min-w-0 flex-col">
              <div className="flex min-w-0 items-start justify-between gap-3">
                {title(row)}
                <div className="shrink-0 pt-2.5">{status(row)}</div>
              </div>
              {client(row)}
            </div>
            {used(row)}
            <div className="text-label flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              {budget(row)}
              <span className="text-muted">{days(row)}</span>
            </div>
            <p className="text-micro text-muted">
              {t('changed')}: {formatDate(row.updated_at, locale)}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
