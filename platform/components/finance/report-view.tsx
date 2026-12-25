import { Suspense, type ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Report } from '@/lib/finance/narrow';
import { formatDate, formatDateTime, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount, formatCount } from '@/lib/money';
import { campaignDays, MOST_CLIPS } from '@/lib/results/data';
import type { Figure, TotalFigure } from '@/lib/results/narrow';
import { CampaignCover } from '@/components/brand-campaigns/campaign-cover';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { ClipLink } from '@/components/clips/clip-link';
import { Handle } from '@/components/clips/handle';
import { DayColumns } from '@/components/results/day-columns';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { BudgetBar } from '@/components/ui/budget-bar';
import { surfaceClass } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { Icon } from '@/components/ui/icon';
import { Logo } from '@/components/ui/logo';
import { PlatformIcon } from '@/components/ui/platform-icon';

const head = 'text-micro pb-2 text-start font-medium whitespace-nowrap text-muted';

/** A part of the document under its own title. It is not cut from its first line in print. */
function Part({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 print:break-inside-auto">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 print:break-after-avoid">
        <h3 className="t-h4">{title}</h3>
        {note}
      </div>
      {children}
    </section>
  );
}

/**
 * A campaign's report, the same for the client and the agency: figures from approved readings
 * and from the ledger. Final once the campaign is settled; until then it says it may change.
 * One sheet, read from the top and printed as it stands. `titled` puts the campaign's name on
 * it, for a page whose own title is another.
 */
export async function ReportView({ report, titled = false, action, locale }: { report: Report; titled?: boolean; /** Opposite the title, and not on paper. */ action?: ReactNode; locale: Locale }) {
  const t = await getTranslations('reports');
  const tc = await getTranslations('common');
  const tp = await getTranslations('platforms');
  const tr = await getTranslations('rewards');
  const ts = await getTranslations('results');
  const { money, billing, clips, pricing, ledger, views, is_simulated: simulated } = report;
  const amount = (halalas: number) => <Amount halalas={halalas} locale={locale} />;
  const final = report.settled_at !== null;
  const rate = pricing.model === 'fixed' ? null : pricing.rate_per_1000;
  const fixed = pricing.model === 'cpm' ? null : pricing.fixed_reward;
  const readings = ({ source, latest_at: latest }: TotalFigure) =>
    source === null || latest === null ? tr('views.none') : `${source === 'mixed' ? ts('source.mixed') : tr(`source.${source}`)} · ${ts('views.latest', { when: formatDateTime(latest, locale) })}`;
  const reading = (figure: Figure | null) => (figure === null ? tr('views.none') : `${tr(`source.${figure.source}`)} · ${tr('views.readAt', { when: formatDateTime(figure.captured_at, locale) })}`);
  const read = report.platforms.filter(({ figure }) => figure.clips > 0);

  const facts: { label: string; value: ReactNode; note?: ReactNode }[] = [
    { label: t('spent'), value: <Amount halalas={money.spent} size="strip" simulated={simulated} locale={locale} /> },
    { label: t('ofBudget'), value: <Amount halalas={money.budget} size="strip" locale={locale} /> },
    {
      label: t('clips.approved'),
      value: <span className="num text-[19px] leading-tight font-extrabold">{formatCount(clips.approved)}</span>,
      note: t('clips.of', { submitted: formatCount(clips.submitted), rejected: formatCount(clips.rejected), reversed: formatCount(clips.reversed) }),
    },
    { label: t('clips.clippers'), value: <span className="num text-[19px] leading-tight font-extrabold">{formatCount(clips.clippers)}</span> },
  ];
  if (fixed !== null) facts.push({ label: t('fixed'), value: <Amount halalas={fixed} size="strip" locale={locale} /> });
  const accounts: Definition[] = [{ label: t('budget'), value: amount(money.budget) }];
  if (billing) {
    accounts.push({ label: t('fee'), value: amount(billing.fee) });
    if (billing.vat > 0) accounts.push({ label: t('vat'), value: amount(billing.vat) });
    accounts.push({ label: t('total'), value: amount(billing.total) });
  }
  if (final) accounts.push({ label: t('returned'), value: amount(money.returned), note: t('returnedNote') });

  return (
    <article className={`${surfaceClass} flex flex-col print:rounded-none print:ring-0`}>
      <div className="hidden items-center justify-between gap-4 border-b border-line pb-4 print:flex">
        <Logo label={tc('brand')} />
        <p className="text-small text-end">
          <LocalText ar={report.client_ar} en={report.client_en} locale={locale} />
        </p>
      </div>
      <header className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 border-b border-line-soft p-4 md:px-6 md:py-5 print:px-0">
        {titled ? <CampaignCover id={report.id} /> : null}
        <div className="flex min-w-0 flex-1 basis-52 flex-col">
          {titled ? (
            <>
              <p className="text-label font-semibold text-blue-700">{t(final ? 'final' : 'running')}</p>
              <h2 className="t-h3 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <LocalText ar={report.title_ar} en={report.title_en} locale={locale} />
                <CampaignStatusChip status={report.status} />
              </h2>
            </>
          ) : (
            <h2 className="t-h3">{t(final ? 'final' : 'running')}</h2>
          )}
          <p className="text-label text-muted">
            {titled ? (
              <>
                <bdi dir="ltr" className="num">
                  {report.code}
                </bdi>
                {' · '}
              </>
            ) : null}
            {report.starts_at !== null && report.ends_at !== null ? `${t('periodOf', { from: formatDate(report.starts_at, locale), to: formatDate(report.ends_at, locale) })} · ` : null}
            {final ? t('settledOn', { date: formatDate(report.settled_at ?? '', locale) }) : t('runningNote')}
          </p>
        </div>
        {action ? <div className="max-sm:w-full max-sm:*:w-full print:hidden">{action}</div> : null}
      </header>

      <div className="flex min-w-0 flex-col gap-7 p-4 pb-5 md:gap-8 md:px-6 md:pt-5 print:gap-6 print:px-0">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex min-w-0 flex-wrap items-end gap-x-10 gap-y-3">
              <p className="flex flex-col">
                <span className="num text-[46px] leading-none font-black md:text-[62px]">{formatCount(views.views)}</span>
                <span className="text-small mt-1.5 text-muted">{t('views')}</span>
              </p>
              <div className="flex flex-col">
                {report.cost_per_1000 === null ? <p className="text-small font-semibold">{t('noCost')}</p> : <Amount halalas={report.cost_per_1000} size="key" locale={locale} />}
                <p className="text-small mt-1.5 text-muted">{rate === null ? t('cost') : t.rich('costAgreed', { rate: () => <strong className="font-semibold">{amount(rate)}</strong> })}</p>
              </div>
            </div>
            <p className="text-micro text-muted">{readings(views)}</p>
          </div>
          <dl className="grid min-w-0 grid-cols-2 gap-x-6 gap-y-4 border-y border-line-soft py-4 md:flex md:flex-wrap md:justify-between print:flex print:flex-wrap print:justify-between">
            {facts.map((fact) => (
              <div key={fact.label} className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-micro text-muted">{fact.label}</dt>
                <dd>{fact.value}</dd>
                {fact.note ? <dd className="text-micro text-muted">{fact.note}</dd> : null}
              </div>
            ))}
          </dl>
        </div>

        {/* It follows the rest of the report, which does not wait for it. */}
        {views.views > 0 && views.clips <= MOST_CLIPS ? (
          <Suspense
            fallback={
              <Part title={t('days.title')}>
                <Skeleton className="h-68 md:h-76" />
              </Part>
            }
          >
            <DaysPart campaignId={report.id} views={views} locale={locale} />
          </Suspense>
        ) : views.views > 0 ? (
          <p className="text-label text-muted print:hidden">{t('days.tooMany', { count: MOST_CLIPS })}</p>
        ) : null}

        {read.length > 1 ? (
          <Part title={t('byPlatform')}>
            <table className="text-small w-full border-collapse">
              <caption className="sr-only">{t('byPlatform')}</caption>
              <thead>
                <tr className="border-b border-line-soft">
                  <th scope="col" className={head}>
                    {t('columns.platform')}
                  </th>
                  <th scope="col" className={`${head} max-sm:text-end`}>
                    {t('columns.share')}
                  </th>
                  <th scope="col" className={`${head} ps-5`}>
                    {t('columns.views')}
                  </th>
                  <th scope="col" className={`${head} max-md:hidden print:table-cell`}>
                    {t('columns.source')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {read.map(({ platform, figure }) => {
                  const share = views.views === 0 ? 0 : Math.round((figure.views / views.views) * 100);
                  return (
                    <tr key={platform} className="border-b border-line-soft print:break-inside-avoid">
                      <th scope="row" className="py-3 text-start font-medium">
                        <span className="flex items-center gap-2.5">
                          <PlatformIcon platform={platform} className="size-4.5" />
                          {tp(platform)}
                        </span>
                      </th>
                      <td className="py-3 max-sm:text-end">
                        <span className="flex items-center gap-3 max-sm:justify-end">
                          <svg aria-hidden="true" viewBox="0 0 100 8" preserveAspectRatio="none" className="h-2 w-full max-w-60 rounded-full max-sm:hidden rtl:-scale-x-100">
                            <rect width="100" height="8" className="fill-line" />
                            <rect width={share} height="8" className="fill-blue-600" />
                          </svg>
                          <span className="num text-muted">{formatPercent(share, locale)}</span>
                        </span>
                      </td>
                      <td className="num py-3 ps-5 text-start text-[16px] font-extrabold">{formatCount(figure.views)}</td>
                      <td className="text-micro py-3 text-muted max-md:hidden print:table-cell">{readings(figure)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Part>
        ) : null}

        <Part title={t('money')} note={simulated ? <span className="text-micro flex flex-wrap items-center gap-2 text-muted"><SimulatedChip />{t('simulated')}</span> : null}>
          <div className="grid min-w-0 gap-x-10 gap-y-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:items-start print:grid-cols-2 print:[print-color-adjust:exact]">
            {/* On paper the key's three dots are background colours, which a browser leaves out unless told. */}
            <BudgetBar
              spent={money.spent}
              reserved={money.reserved}
              total={money.budget}
              remaining={money.remaining}
              currency={tc('currency')}
              labels={{ spent: tc('budget.spent'), reserved: tc('budget.reserved'), remaining: tc('budget.remaining') }}
            />
            <DefinitionList rows items={accounts} />
          </div>
        </Part>

        <Part title={t('rows')}>
          {report.rows.length > 0 ? (
            <>
              <table className="text-small w-full border-collapse max-md:hidden print:table">
                <caption className="sr-only">{t('rowsLead')}</caption>
                <thead>
                  <tr className="border-b border-line-soft">
                    {(['clip', 'views', 'reward', 'source'] as const).map((column) => (
                      <th key={column} scope="col" className={`${head} not-first:ps-5`}>
                        {t(`columns.${column}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row) => (
                    <tr key={row.clip_id} className="border-b border-line-soft last:border-0 print:break-inside-avoid">
                      <th scope="row" className="py-2 text-start font-normal">
                        <span className="flex min-w-0 items-center gap-3">
                          <ClipThumb label={tp(row.platform)} platform={row.platform} seed={row.url} size="sm" />
                          {/* A sheet of paper is as narrow as a phone, where the address is cut: on paper it is written whole. */}
                          <span className="flex min-w-0 flex-col items-start print:[&_a_.text-micro]:line-clamp-none">
                            <span className="font-semibold">
                              <Handle handle={row.handle} />
                            </span>
                            <ClipLink url={row.url} platform={row.platform} />
                          </span>
                        </span>
                      </th>
                      <td className="py-2 ps-5">
                        <span className="num text-[16px] font-extrabold">{row.figure === null ? '—' : formatCount(row.figure.views)}</span>
                      </td>
                      <td className="py-2 ps-5">{amount(row.reward)}</td>
                      <td className="text-micro py-2 ps-5 text-muted">{reading(row.figure)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ul className="flex min-w-0 flex-col divide-y divide-line-soft md:hidden print:hidden">
                {report.rows.map((row) => (
                  <li key={row.clip_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 py-3 first:pt-0">
                    <ClipThumb label={tp(row.platform)} platform={row.platform} seed={row.url} size="sm" />
                    <div className="text-small flex min-w-0 flex-col items-start">
                      <span className="font-semibold">
                        <Handle handle={row.handle} />
                      </span>
                      <ClipLink url={row.url} platform={row.platform} />
                      <span className="text-micro text-muted">{reading(row.figure)}</span>
                    </div>
                    <div className="text-small flex flex-col items-end">
                      <span className="num text-[16px] font-extrabold">{row.figure === null ? '—' : formatCount(row.figure.views)}</span>
                      <span className="text-muted">{amount(row.reward)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-small text-muted">{t('noRows')}</p>
          )}
          {clips.approved > report.rows.length ? <p className="text-label text-muted">{t('rowsCut', { shown: formatCount(report.rows.length), all: formatCount(clips.approved) })}</p> : null}
        </Part>

        <div className="text-micro flex flex-col gap-2 border-t border-line-soft pt-4 text-muted">
          {ledger ? (
            ledger.matches ? (
              <p className="flex items-center gap-2">
                <Icon name="check" className="size-4 text-ok-fg" />
                {t('matches', { spent: formatAmount(ledger.spent) })}
              </p>
            ) : (
              <Alert tone="no">{t('differs', { spent: formatAmount(money.spent), ledger: formatAmount(ledger.spent) })}</Alert>
            )
          ) : null}
          <p>
            {t('basis')} {t('madeAt', { when: formatDateTime(report.made_at, locale) })}
          </p>
        </div>
      </div>
    </article>
  );
}

async function DaysPart({ campaignId, views, locale }: { campaignId: string; views: TotalFigure; locale: Locale }) {
  const days = await campaignDays(campaignId, views);
  if (days === null) return null;
  const t = await getTranslations('reports.days');
  return (
    <Part title={t(days.step === 7 ? 'titleWeeks' : 'title')} note={<span className="text-micro text-muted">{t('lead')}</span>}>
      <DayColumns series={days} locale={locale} />
    </Part>
  );
}
