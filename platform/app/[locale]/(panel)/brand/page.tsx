import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCan } from '@/lib/auth/permissions';
import { brandCampaigns, countCampaigns } from '@/lib/campaigns/data';
import { clipCounts } from '@/lib/clips/data';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { brandPerformance } from '@/lib/results/data';
import { CampaignTable } from '@/components/brand-campaigns/campaign-table';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { TotalViews } from '@/components/results/figures';
import { PerformanceBudget, PerformanceDetails, PerformanceFacts } from '@/components/results/performance-card';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: '' }, ({ t }) => t('panel.brand.home.title'));

/** What the client's campaigns came to together, what waits for their opinion, and the campaigns that run now. */
export default async function BrandHomePage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand');
  const orgId = brand.org_id;
  const [total, performance, counts, current] = await Promise.all([
    countCampaigns({ orgId }),
    brandPerformance(orgId),
    clipCounts({ side: 'brand', orgId }),
    brandCampaigns(orgId, { show: 'current', page: 1 }),
  ]);
  const t = await getTranslations('panel');
  const tb = await getTranslations('brandCampaigns.home');
  const th = await getTranslations('results.brandHome');
  const tp = await getTranslations('results.performance');
  const tr = await getTranslations('roles');
  const canRequest = brandCan(brand, 'request_campaign');
  const awaiting = brandCan(brand, 'review_clips') ? (counts?.awaiting_opinion ?? 0) : 0;
  const ran = performance !== null && performance.campaigns > 0 ? performance : null;
  const create = (
    <Link href="/brand/campaigns/new" className={buttonClass()}>
      {t('brand.home.emptyAction')}
    </Link>
  );

  return (
    <PanelShell context={context} panel="brand" current="">
      <PageHeader eyebrow={<LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />} title={t('brand.home.title')} action={total > 0 && canRequest ? create : undefined} />
      {ran ? (
        <Stage
          titleAs="h2"
          title={th('ran', { count: ran.campaigns, shown: formatCount(ran.campaigns) })}
          aside={
            <div className="flex flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,24px)] text-ink">
              <TotalViews total={ran.views} locale={locale} size="lg" />
              <PerformanceFacts performance={ran} counts={counts} locale={locale} />
              <div>
                <Link href="/brand/clips" className={buttonClass('secondary')}>
                  {tp('openClips')}
                </Link>
              </div>
            </div>
          }
        >
          <p className="text-small font-semibold text-blue-on">{tp('spentLabel')}</p>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <Amount halalas={ran.spent} simulated={ran.is_simulated} size="stage" locale={locale} />
            <span className="text-body font-semibold">
              {tp('of')} <Amount halalas={ran.budget} locale={locale} />
            </span>
          </p>
          <PerformanceBudget performance={ran} tone="on-stage" />
        </Stage>
      ) : (
        <Stage titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
          <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
            {brand.roles.map((role) => (
              <li key={role}>
                <StatusChip tone="info">{tr(role)}</StatusChip>
              </li>
            ))}
          </ul>
          <p className="text-body max-w-[60ch] text-blue-on">{total > 0 ? tb('stageLead', { count: total }) : t('brand.home.stageLead')}</p>
        </Stage>
      )}
      {awaiting > 0 ? (
        <Card
          title={th('awaiting')}
          action={
            <Link href="/brand/clips?show=awaiting" className={buttonClass()}>
              {th('awaitingAction')}
            </Link>
          }
        >
          <p className="text-body">{th('awaitingBody', { count: awaiting, shown: formatCount(awaiting) })}</p>
        </Card>
      ) : null}
      {ran ? (
        <Card title={tp('title')} lead={tp('lead')}>
          <PerformanceDetails performance={ran} locale={locale} />
        </Card>
      ) : null}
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
        <Card
          title={th('campaigns')}
          action={
            <Link href="/brand/campaigns" className={buttonClass('text')}>
              {th('all')}
            </Link>
          }
        >
          <CampaignTable rows={current.rows.slice(0, 5)} locale={locale} empty={<p className="text-body text-muted">{tb('noneNow')}</p>} />
        </Card>
      )}
    </PanelShell>
  );
}
