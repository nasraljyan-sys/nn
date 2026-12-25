import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { CampaignListItem, CampaignStatus } from '@/lib/campaigns/types';
import type { ListedReport } from '@/lib/finance/narrow';
import { formatDate, formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { Period } from '@/components/campaigns/period';
import { PlatformMarks } from '@/components/campaigns/platform-marks';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { BudgetBar } from '@/components/ui/budget-bar';
import { DemoChip } from '@/components/ui/chips';
import { StatusChip } from '@/components/ui/status-chip';
import { CampaignCover } from './campaign-cover';

const isRunning = ({ status }: CampaignListItem) => status === 'active' || status === 'paused';
/** Those that work now before the rest, each in the order it came in. */
export const runningFirst = (rows: CampaignListItem[]) => [...rows.filter(isRunning), ...rows.filter((row) => !isRunning(row))];

/** The groups a list of campaigns is read in: those that work now, those before their start, those that are over. */
const groups = { running: ['active', 'paused'], before: ['draft', 'in_review', 'approved'], over: ['completed', 'settled', 'cancelled'] } as const satisfies Record<string, readonly CampaignStatus[]>;

interface Shown {
  row: CampaignListItem;
  /** What it came to, once it started. */
  figures: ListedReport | undefined;
  locale: Locale;
}

/** The budget as it stands: what was asked for, until the agency sets its own figure, fixed at approval; how much of it was spent once the campaign started. */
async function Budget({ row, figures, locale }: Shown) {
  const t = await getTranslations('brandCampaigns.list');
  const tc = await getTranslations('common');
  if (figures) {
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <BudgetBar compact spent={figures.spent} reserved={0} total={figures.budget} currency={tc('currency')} labels={{ spent: '', reserved: '', remaining: '' }} />
        <p className="text-label flex flex-wrap items-baseline justify-between gap-x-3 text-muted">
          <span>
            {t('spent')}{' '}
            <span className="text-small text-ink">
              <Amount halalas={figures.spent} simulated={figures.is_simulated} locale={locale} />
            </span>
          </span>
          <span>
            {t('of')} <Amount halalas={figures.budget} locale={locale} />
          </span>
        </p>
      </div>
    );
  }
  const [halalas, label] =
    row.rewards_budget === null ? [row.requested_budget, t('budgetRequested')] : [row.rewards_budget, t(row.status === 'draft' || row.status === 'in_review' ? 'budgetProposed' : 'budgetAgreed')];
  return (
    <p className="flex flex-col">
      <Amount halalas={halalas} locale={locale} />
      {halalas === null ? null : <span className="text-micro text-muted">{label}</span>}
    </p>
  );
}

/** The approved views, with where they came from and when they were last read. */
async function Views({ figures, locale }: Omit<Shown, 'row'>) {
  const t = await getTranslations('brandCampaigns.list');
  const tr = await getTranslations('results');
  const ts = await getTranslations('rewards');
  if (!figures) return <span className="text-label text-muted">{t('notStarted')}</span>;
  const { views, source, latest_at: latest } = figures.figure;
  if (source === null || latest === null) return <span className="text-label text-muted">{ts('views.none')}</span>;
  return (
    <span className="flex flex-col">
      <span className="num self-start text-[19px] leading-tight font-extrabold">{formatCount(views)}</span>
      <span className="text-micro text-muted">
        {source === 'mixed' ? tr('source.mixed') : ts(`source.${source}`)} · {tr('views.latest', { when: formatDateTime(latest, locale) })}
      </span>
    </span>
  );
}

/** Its name as the way to it, its state and what it is for. */
async function Name({ row, locale }: Omit<Shown, 'figures'>) {
  const t = await getTranslations('brandCampaigns.list');
  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5">
      <Link href={`/brand/campaigns/${row.id}`} className="inline-flex min-h-11 items-center text-body font-semibold underline-offset-4 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline desk:min-h-6">
        <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />
      </Link>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <CampaignStatusChip status={row.status} />
        {row.pause_requested_at !== null ? <StatusChip tone="wait">{t('pauseRequested')}</StatusChip> : null}
        <PlatformMarks platforms={row.platforms} names={false} />
      </div>
      <div className="text-micro flex flex-wrap items-center gap-2 text-muted">
        <span dir="ltr" className="num">
          {row.code}
        </span>
        {row.is_demo ? <DemoChip /> : null}
      </div>
    </div>
  );
}

async function Days({ row, locale }: Omit<Shown, 'figures'>) {
  const t = await getTranslations('brandCampaigns.list');
  return (
    <span className="flex flex-col">
      {row.starts_at !== null && row.ends_at !== null ? (
        <span className="text-label">
          <Period start={row.starts_at} end={row.ends_at} locale={locale} />
        </span>
      ) : (
        <span className="text-label text-muted">{t('noDays')}</span>
      )}
      <span className="text-micro text-muted">{t('changed', { date: formatDate(row.updated_at, locale) })}</span>
    </span>
  );
}

/** One client's campaigns as rows: beside other things on the overview, and everywhere on narrow screens. */
export function CampaignRows({ rows, reports, label, locale }: { rows: CampaignListItem[]; reports: ListedReport[]; label: string; locale: Locale }) {
  return (
    <ul aria-label={label} className="flex min-w-0 flex-col divide-y divide-line-soft">
      {rows.map((row) => {
        const figures = reports.find(({ campaign_id }) => campaign_id === row.id);
        return (
          <li key={row.id} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3.5 gap-y-3 py-3.5 md:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.9fr)] md:items-center md:gap-x-5">
            <CampaignCover id={row.id} draft={row.status === 'draft'} />
            <Name row={row} locale={locale} />
            {/* On phones a campaign that has not started takes one line for both. */}
            <div className={`max-md:col-span-2 max-md:grid max-md:gap-x-5 max-md:gap-y-3 md:contents ${figures ? '' : 'max-md:grid-cols-[auto_minmax(0,1fr)]'}`}>
              <Budget row={row} figures={figures} locale={locale} />
              <div className={`flex items-start gap-x-6 gap-y-1.5 md:flex-col ${figures ? 'max-md:*:flex-1' : ''}`}>
                {figures ? <Views figures={figures} locale={locale} /> : null}
                <Days row={row} locale={locale} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** One client's campaigns, for its own people: a table in groups on wide screens, rows in the same groups on narrow ones. */
export async function CampaignTable({ rows, reports, empty, locale }: { rows: CampaignListItem[]; reports: ListedReport[]; empty: ReactNode; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.list');
  if (rows.length === 0) return <>{empty}</>;
  const parts = (['running', 'before', 'over'] as const).map((key) => ({ key, rows: rows.filter(({ status }) => (groups[key] as readonly CampaignStatus[]).includes(status)) })).filter((part) => part.rows.length > 0);
  const head = 'text-micro px-4 py-3 text-start font-medium text-muted first:ps-5 last:pe-5';
  const cell = 'px-4 py-3.5 text-start align-middle font-normal first:ps-5 last:pe-5';
  return (
    <div className="min-w-0 overflow-hidden rounded-card bg-surface ring-1 ring-line">
      <table className="text-small hidden w-full border-collapse desk:table">
        <caption className="sr-only">{t('caption')}</caption>
        <thead>
          <tr>
            {(['campaign', 'budget', 'views', 'days'] as const).map((key) => (
              <th key={key} scope="col" className={head}>
                {t(`columns.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        {parts.map((part) => (
          <tbody key={part.key}>
            <tr className="border-y border-line bg-paper">
              <th scope="rowgroup" colSpan={4} className="text-micro px-5 py-1.5 text-start font-semibold text-muted">
                {t(`groups.${part.key}`)}
              </th>
            </tr>
            {part.rows.map((row) => {
              const figures = reports.find(({ campaign_id }) => campaign_id === row.id);
              return (
                <tr key={row.id} className="border-b border-line-soft transition-colors duration-100 last:border-0 hover:bg-paper">
                  <th scope="row" className={`${cell} w-[34%]`}>
                    <div className="flex items-center gap-4">
                      <CampaignCover id={row.id} draft={row.status === 'draft'} size="lg" />
                      <Name row={row} locale={locale} />
                    </div>
                  </th>
                  <td className={`${cell} w-[30%]`}>
                    <Budget row={row} figures={figures} locale={locale} />
                  </td>
                  <td className={cell}>
                    <Views figures={figures} locale={locale} />
                  </td>
                  <td className={cell}>
                    <Days row={row} locale={locale} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
      <div className="desk:hidden">
        {parts.map((part) => (
          <section key={part.key} aria-label={t(`groups.${part.key}`)} className="not-first:border-t not-first:border-line">
            <h2 className="text-micro border-b border-line bg-paper px-4 py-1.5 font-semibold text-muted">{t(`groups.${part.key}`)}</h2>
            <div className="px-4">
              <CampaignRows rows={part.rows} reports={reports} label={t(`groups.${part.key}`)} locale={locale} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
