import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCan } from '@/lib/auth/permissions';
import { brandCampaigns, countCampaigns } from '@/lib/campaigns/data';
import { brandClips, clipCounts } from '@/lib/clips/data';
import { campaignReport, reportsList } from '@/lib/finance/data';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { brandPerformance } from '@/lib/results/data';
import { CampaignRows, runningFirst } from '@/components/brand-campaigns/campaign-table';
import { ScopePicker } from '@/components/brand-campaigns/scope-picker';
import { WaitingPanel } from '@/components/brand-clips/waiting-panel';
import { LocalText } from '@/components/campaigns/long-text';
import { Period } from '@/components/campaigns/period';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { MoneyStrip } from '@/components/results/money-strip';
import { PerformanceBoard } from '@/components/results/performance-board';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: '' }, ({ t }) => t('panel.brand.home.title'));

/**
 * What the client's campaigns came to together, or one of them: money first, then the views and
 * the clips that brought them, then what waits for this person and the campaigns that run now.
 */
export default async function BrandHomePage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand');
  const orgId = brand.org_id;
  const [total, reports, counts, current] = await Promise.all([
    countCampaigns({ orgId }),
    reportsList(orgId),
    clipCounts({ side: 'brand', orgId }),
    brandCampaigns(orgId, { show: 'current', page: 1 }),
  ]);
  // Somebody else's campaign, or one that has not started, narrows nothing: it is as if it had not been asked for.
  const chosen = reports.find(({ campaign_id }) => campaign_id === query('campaign')) ?? null;
  // The figures of a single campaign can be set beside what was agreed for it.
  const single = chosen ?? (reports.length === 1 ? reports[0] : undefined);
  const canRequest = brandCan(brand, 'request_campaign');
  const awaiting = brandCan(brand, 'review_clips') ? (counts?.awaiting_opinion ?? 0) : 0;
  const [performance, scopeCounts, report, waiting] = await Promise.all([
    brandPerformance(orgId, chosen?.campaign_id),
    chosen ? clipCounts({ side: 'brand', orgId, campaignId: chosen.campaign_id }) : counts,
    single ? campaignReport(single.campaign_id) : null,
    awaiting > 0 ? brandClips(orgId, { show: 'awaiting', page: 1 }) : null,
  ]);
  const t = await getTranslations('panel');
  const tb = await getTranslations('brandCampaigns.home');
  const tp = await getTranslations('brandCampaigns.page');
  const th = await getTranslations('results.brandHome');
  const ts = await getTranslations('results.strip');
  const tr = await getTranslations('roles');
  const ran = performance !== null && performance.campaigns > 0 ? performance : null;
  const drafts = canRequest ? current.rows.filter(({ status }) => status === 'draft').slice(0, 2) : [];
  const waits = awaiting > 0 || drafts.length > 0;
  const create = (
    <Link href="/brand/campaigns/new" className={buttonClass()}>
      <Icon name="plus" />
      {t('brand.home.emptyAction')}
    </Link>
  );

  return (
    <PanelShell context={context} panel="brand" current="">
      <PageHeader
        eyebrow={
          // On narrow screens the bar above says it already.
          <span className="max-lg:hidden">
            <LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />
          </span>
        }
        title={chosen ? <LocalText ar={chosen.title_ar} en={chosen.title_en} locale={locale} /> : t('brand.home.title')}
        chip={
          <>
            {chosen ? <CampaignStatusChip status={chosen.status} /> : null}
            {reports.length > 1 ? (
              <ScopePicker
                label={chosen ? th('otherScope') : th('ran', { count: reports.length, shown: formatCount(reports.length) })}
                title={th('scope')}
                items={[
                  { key: '', href: '/brand', name: th('all'), current: chosen === null },
                  ...reports.map((row) => ({
                    key: row.campaign_id,
                    href: `/brand?campaign=${row.campaign_id}`,
                    name: <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />,
                    note: th('scopeViews', { views: formatCount(row.figure.views) }),
                    current: row === chosen,
                  })),
                ]}
              />
            ) : null}
          </>
        }
        lead={chosen && report?.starts_at && report.ends_at ? <Period start={report.starts_at} end={report.ends_at} locale={locale} /> : undefined}
        action={
          chosen || awaiting > 0 || (total > 0 && canRequest) ? (
            <>
              {/* On narrow screens the panel that says so is far below. */}
              {awaiting > 0 ? (
                <Link href="/brand/clips?show=awaiting" className={buttonClass('secondary', 'lg:hidden')}>
                  {tp('head.opinion', { count: awaiting, shown: formatCount(awaiting) })}
                </Link>
              ) : null}
              {chosen ? (
                <Link href={`/brand/campaigns/${chosen.campaign_id}`} className={buttonClass('secondary')}>
                  {th('openCampaign')}
                </Link>
              ) : null}
              {canRequest ? create : null}
            </>
          ) : undefined
        }
      />
      {ran ? (
        <>
          <MoneyStrip
            money={ran}
            cost={ran.cost_per_1000}
            pricing={report?.pricing}
            simulated={ran.is_simulated}
            // What a settled campaign did not spend is neither spent nor left, and the bar would not add up without a word.
            note={(chosen ? [chosen] : reports).some(({ settled_at }) => settled_at !== null) ? ts('returned') : undefined}
            locale={locale}
          />
          <PerformanceBoard performance={ran} counts={scopeCounts} rows={report?.rows} allHref={chosen ? `/brand/clips?campaign=${chosen.campaign_id}` : '/brand/clips'} named={!single} locale={locale} />
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="t-h3">{t('greeting', { name: context.full_name ?? '' })}</p>
          <p className="text-body max-w-[60ch] text-muted">{total > 0 ? tb('stageLead', { count: total }) : t('brand.home.stageLead')}</p>
          <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
            {brand.roles.map((role) => (
              <li key={role}>
                <StatusChip tone="info">{tr(role)}</StatusChip>
              </li>
            ))}
          </ul>
        </div>
      )}
      {total === 0 ? (
        <EmptyState
          icon="megaphone"
          title={t('brand.home.emptyTitle')}
          body={
            <>
              <p>{t('brand.home.emptyBody')}</p>
              {canRequest ? null : <p className="mt-2 font-semibold">{t('brand.home.noPermission')}</p>}
            </>
          }
          action={canRequest ? create : undefined}
        />
      ) : (
        <div className={waits ? 'grid min-w-0 items-start gap-4 md:gap-5 desk:grid-cols-[320px_minmax(0,1fr)]' : ''}>
          {waits ? <WaitingPanel awaiting={awaiting} clips={waiting?.rows ?? []} drafts={drafts} locale={locale} /> : null}
          <Card
            title={th('campaigns')}
            action={
              <Link href="/brand/campaigns" className={buttonClass('text', 'text-small -mx-4')}>
                {th('all')}
              </Link>
            }
          >
            {current.rows.length > 0 ? <CampaignRows rows={runningFirst(current.rows).slice(0, 5)} reports={reports} label={th('campaigns')} locale={locale} /> : <p className="text-body text-muted">{tb('noneNow')}</p>}
          </Card>
        </div>
      )}
    </PanelShell>
  );
}
