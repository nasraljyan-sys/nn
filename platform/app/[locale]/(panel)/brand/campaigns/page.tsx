import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCan } from '@/lib/auth/permissions';
import { brandCampaigns, countCampaigns } from '@/lib/campaigns/data';
import { reportsList } from '@/lib/finance/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { CampaignTable } from '@/components/brand-campaigns/campaign-table';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'campaigns' }, ({ t }) => t('brandCampaigns.list.title'));

/** The client's own campaigns, newest first and in groups: the current ones, unless the past ones or all are asked for. */
export default async function BrandCampaignsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/campaigns');
  // `current` is what the page shows by itself, so it has no place in the address.
  const show = choiceParam(query('show') ?? undefined, ['past', 'all']);
  const page = pageParam(query('page') ?? undefined);
  const [campaigns, total, drafts, running, reports] = await Promise.all([
    brandCampaigns(brand.org_id, { show: show ?? 'current', page }),
    countCampaigns({ orgId: brand.org_id }),
    countCampaigns({ orgId: brand.org_id, statuses: ['draft'] }),
    countCampaigns({ orgId: brand.org_id, statuses: ['active', 'paused'] }),
    reportsList(brand.org_id),
  ]);
  const t = await getTranslations('brandCampaigns.list');
  const canRequest = brandCan(brand, 'request_campaign');
  const create = canRequest ? (
    <Link href="/brand/campaigns/new" className={buttonClass()}>
      <Icon name="plus" />
      {t('new')}
    </Link>
  ) : undefined;

  return (
    <PanelShell context={context} panel="brand" current="campaigns">
      <PageHeader
        title={t('title')}
        lead={total === 0 ? t('lead') : [t('stage.running', { count: running }), ...(drafts > 0 ? [t('stage.drafts', { count: drafts })] : [])].join(' · ')}
        action={total > 0 ? create : undefined}
      />
      {total === 0 ? (
        <EmptyState icon="megaphone" title={t(canRequest ? 'stage.first' : 'empty.title')} body={t(canRequest ? 'stage.firstLead' : 'empty.noPermission')} action={create} />
      ) : (
        <>
          <FilterLinks
            label={t('filters.label')}
            pathname="/brand/campaigns"
            param="show"
            current={show}
            options={[
              { value: undefined, label: t('filters.current') },
              { value: 'past', label: t('filters.past') },
              { value: 'all', label: t('filters.all') },
            ]}
          />
          <CampaignTable
            rows={campaigns.rows}
            reports={reports}
            locale={locale}
            empty={
              <EmptyState
                icon="megaphone"
                title={t('empty.noneTitle')}
                body={t('empty.noneBody')}
                action={
                  <Link href="/brand/campaigns?show=all" className={buttonClass('secondary')}>
                    {t('empty.showAll')}
                  </Link>
                }
              />
            }
          />
          <Pager pathname="/brand/campaigns" query={{ show }} page={campaigns.page} hasPrevious={campaigns.hasPrevious} hasNext={campaigns.hasNext} />
        </>
      )}
    </PanelShell>
  );
}
