import { getTranslations } from 'next-intl/server';
import type { ListedReport, Report } from '@/lib/finance/narrow';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { CampaignCover } from '@/components/brand-campaigns/campaign-cover';
import { ScopePicker } from '@/components/brand-campaigns/scope-picker';
import { LocalText } from '@/components/campaigns/long-text';
import { PrintButton } from './print-button';
import { ReportView } from './report-view';

/** The order reports are offered in: what runs first, then by what it reached. */
const standing = ({ status }: ListedReport) => (status === 'active' ? 0 : status === 'paused' ? 1 : 2);
export const leadingFirst = (reports: ListedReport[]) => [...reports].sort((a, b) => standing(a) - standing(b) || b.figure.views - a.figure.views);

/** A client's reports: one open as a sheet, the others beside it, or in a list that opens above it on narrower screens. */
export async function ReportDesk({ report, reports, locale }: { report: Report; reports: ListedReport[]; locale: Locale }) {
  const t = await getTranslations('reports');
  const listed = leadingFirst(reports).map((row) => ({
    key: row.campaign_id,
    href: `/brand/reports/${row.campaign_id}`,
    name: <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />,
    note: (
      <>
        {row.settled_at === null ? t('soFar') : t('settledCell', { date: formatDate(row.settled_at, locale) })}
        {' · '}
        {t('viewsOf', { count: row.figure.views, shown: formatCount(row.figure.views) })}
      </>
    ),
    current: row.campaign_id === report.id,
  }));
  return (
    <div className="grid min-w-0 items-start gap-4 desk:grid-cols-[minmax(0,1fr)_248px] desk:gap-6">
      {listed.length > 1 ? (
        <>
          <div className="desk:hidden print:hidden">
            <ScopePicker field label={<LocalText ar={report.title_ar} en={report.title_en} locale={locale} />} title={t('list')} items={listed} />
          </div>
          <nav aria-label={t('list')} className="hidden desk:col-start-2 desk:row-start-1 desk:block print:hidden">
            <h2 className="text-label mb-1.5 px-2.5 font-semibold text-muted">{t('list')}</h2>
            <ul className="flex flex-col gap-0.5">
              {listed.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    scroll={false}
                    aria-current={item.current ? 'page' : undefined}
                    className="group flex items-center gap-3 rounded-control p-2 transition-colors duration-100 hover:bg-line-soft aria-[current=page]:bg-blue-100"
                  >
                    <CampaignCover id={item.key} />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-small line-clamp-2 font-semibold group-aria-[current=page]:text-blue-700">{item.name}</span>
                      <span className="text-micro text-muted">{item.note}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      ) : null}
      <div className={`min-w-0 desk:row-start-1 ${listed.length > 1 ? 'desk:col-start-1' : 'desk:col-span-2'}`}>
        <ReportView titled report={report} action={<PrintButton label={t('print')} />} locale={locale} />
      </div>
    </div>
  );
}
