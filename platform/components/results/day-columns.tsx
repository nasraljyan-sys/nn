import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { axisEnd, type DaySeries } from '@/lib/results/days';
import { Icon } from '@/components/ui/icon';

/** One tone for each platform, in the order they are drawn. The key and the table name them too. */
const tones = ['fill-blue-600', 'fill-blue-300', 'fill-ink', 'fill-muted', 'fill-line'] as const;
/** Names under the axis: about this many fit a phone, and this many a desk. */
const NARROW = 4;
const WIDE = 9;

/**
 * Approved views by the day they were read, one column a day and a tone for each platform.
 * Time runs in the reading direction. Pointing at a column shows its figures; the table under
 * the chart has them all, and is what a screen reader gets. Drawn on the server: no script.
 */
export async function DayColumns({ series, locale }: { series: DaySeries; locale: Locale }) {
  const t = await getTranslations('reports.days');
  const tp = await getTranslations('platforms');
  const { days, platforms, step } = series;
  const end = axisEnd(Math.max(...days.map(({ total }) => total)));
  const short = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB', { day: 'numeric', month: locale === 'ar' ? 'long' : 'short', timeZone: 'Asia/Riyadh' });
  const compact = new Intl.NumberFormat(locale === 'ar' ? 'ar-u-nu-latn' : 'en', { notation: 'compact', maximumFractionDigits: 1 });
  const dayOf = (day: string) => short.format(new Date(`${day}T09:00:00Z`));
  const named = ({ day, last }: DaySeries['days'][number]) => (day === last ? dayOf(day) : `${dayOf(day)} – ${dayOf(last)}`);
  const every = (fit: number) => Math.max(1, Math.ceil(days.length / fit));
  const [everyNarrow, everyWide] = [every(NARROW), every(WIDE)];

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {platforms.length > 1 ? (
        <ul aria-hidden="true" className="text-micro flex flex-wrap gap-x-4 gap-y-1 text-muted">
          {platforms.map((platform, i) => (
            <li key={platform} className="flex items-center gap-1.5">
              <svg viewBox="0 0 10 10" className="size-2.5">
                <rect width="10" height="10" rx="2.5" className={tones[i]} />
              </svg>
              {tp(platform)}
            </li>
          ))}
        </ul>
      ) : null}
      <div aria-hidden="true" className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 print:break-inside-avoid">
        <div className="text-micro flex h-44 flex-col justify-between text-end leading-none text-muted md:h-52">
          {[end, end / 2, 0].map((value) => (
            <span key={value} className="-my-1.5 font-medium tabular-nums">
              {compact.format(value)}
            </span>
          ))}
        </div>
        <div className="relative h-44 md:h-52">
          <div className="absolute inset-0 flex flex-col justify-between">
            <span className="border-t border-line-soft" />
            <span className="border-t border-line-soft" />
            <span className="border-t border-line" />
          </div>
          <ol className="absolute inset-0 flex items-stretch justify-start">
            {days.map((column, index) => {
              const height = (column.total / end) * 100;
              return (
                <li key={column.day} className="group relative flex max-w-20 min-w-0 flex-1 items-end justify-center">
                  <svg viewBox="0 0 10 100" preserveAspectRatio="none" className="h-full w-[72%] max-w-7 origin-bottom animate-rise group-hover:opacity-75">
                    {column.views.map((views, i) => {
                      const below = column.views.slice(0, i).reduce((sum, value) => sum + value, 0);
                      return views > 0 ? <rect key={platforms[i]} x="0" width="10" y={(100 - ((below + views) / end) * 100).toFixed(3)} height={((views / end) * 100).toFixed(3)} className={tones[i]} /> : null;
                    })}
                  </svg>
                  <div
                    className={`text-micro pointer-events-none absolute top-0 z-10 hidden w-40 flex-col gap-0.5 rounded-control bg-ink p-2.5 text-surface shadow-float group-hover:flex print:hidden ${index < days.length / 2 ? 'start-0' : 'end-0'} ${height > 0 ? '' : 'group-hover:hidden'}`}
                  >
                    <span className="flex justify-between gap-2 font-semibold">
                      <span>{named(column)}</span>
                      <span className="num">{formatCount(column.total)}</span>
                    </span>
                    {platforms.length > 1
                      ? platforms.map((platform, i) => (
                          <span key={platform} className="flex justify-between gap-2 text-blue-on">
                            <span>{tp(platform)}</span>
                            <span className="num">{formatCount(column.views[i] ?? 0)}</span>
                          </span>
                        ))
                      : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="text-micro col-start-2 flex pt-1.5 text-muted">
          {days.map((column, index) => (
            <span key={column.day} className="flex h-5 max-w-20 min-w-0 flex-1 justify-center">
              <span className={`whitespace-nowrap ${index % everyNarrow === 0 ? '' : 'max-md:hidden'} ${index % everyWide === 0 ? '' : 'md:hidden'}`}>{dayOf(column.day)}</span>
            </span>
          ))}
        </div>
      </div>
      <details className="group/table min-w-0 print:hidden">
        <summary className="text-label -mx-2 inline-flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-control px-2 font-semibold text-blue-700 md:min-h-8 [&::-webkit-details-marker]:hidden">
          {t('table')}
          <Icon name="chevron" className="size-4 transition-transform group-open/table:rotate-180" />
        </summary>
        <div className="max-h-80 min-w-0 overflow-auto" tabIndex={0} role="region" aria-label={t(step === 7 ? 'titleWeeks' : 'title')}>
          <table className="text-small w-full border-collapse">
            <caption className="sr-only">{t('lead')}</caption>
            <thead>
              <tr className="text-micro border-b border-line-soft text-muted">
                <th scope="col" className="py-2 text-start font-medium">
                  {t(step === 7 ? 'week' : 'day')}
                </th>
                {platforms.map((platform) => (
                  <th key={platform} scope="col" className="py-2 ps-4 text-start font-medium">
                    {tp(platform)}
                  </th>
                ))}
                {platforms.length > 1 ? (
                  <th scope="col" className="py-2 ps-4 text-start font-medium">
                    {t('total')}
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {days
                .filter(({ total }) => total > 0)
                .map((column) => (
                  <tr key={column.day} className="border-b border-line-soft last:border-0">
                    <th scope="row" className="py-2 text-start font-normal">
                      {named(column)}
                    </th>
                    {column.views.map((views, i) => (
                      <td key={platforms[i]} className="num py-2 ps-4">
                        {formatCount(views)}
                      </td>
                    ))}
                    {platforms.length > 1 ? <td className="num py-2 ps-4 font-bold">{formatCount(column.total)}</td> : null}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
