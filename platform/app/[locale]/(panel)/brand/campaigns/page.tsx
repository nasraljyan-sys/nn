import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCan } from '@/lib/auth/permissions';
import { brandCampaigns, countCampaigns } from '@/lib/campaigns/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { CampaignTable } from '@/components/brand-campaigns/campaign-table';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'campaigns' }, ({ t }) => t('brandCampaigns.list.title'));

/** The client's own campaigns, newest first: the current ones, unless the past ones or all are asked for. */
export default async function BrandCampaignsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/campaigns');
  // `current` is what the page shows by itself, so it has no place in the address.
  const show = choiceParam(query('show') ?? undefined, ['past', 'all']);
  const page = pageParam(query('page') ?? undefined);
  const [campaigns, total, drafts, running] = await Promise.all([
    brandCampaigns(brand.org_id, { show: show ?? 'current', page }),
    countCampaigns({ orgId: brand.org_id }),
    countCampaigns({ orgId: brand.org_id, statuses: ['draft'] }),
    countCampaigns({ orgId: brand.org_id, statuses: ['active', 'paused'] }),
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
      <PageHeader eyebrow={<LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />} title={t('title')} lead={t('lead')} action={create} />
      <Stage compact titleAs="h2" title={total === 0 ? t('stage.first') : drafts > 0 ? t('stage.drafts', { count: drafts }) : t('stage.running', { count: running })}>
        <p className="text-body max-w-[60ch] text-blue-on">{total === 0 ? t('stage.firstLead') : drafts > 0 ? t('stage.runningToo', { count: running }) : t('stage.noDrafts')}</p>
      </Stage>
      {total === 0 ? (
        <EmptyState icon="megaphone" title={t('empty.title')} body={t(canRequest ? 'empty.body' : 'empty.noPermission')} action={create} />
      ) : (
        <Card>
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
        </Card>
      )}
    </PanelShell>
  );
}
