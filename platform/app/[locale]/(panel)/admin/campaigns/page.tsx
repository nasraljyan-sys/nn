import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { operations } from '@/lib/administration/data';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { countCampaigns, listCampaigns } from '@/lib/campaigns/data';
import { upkeep } from '@/lib/campaigns/upkeep';
import { campaignStatuses } from '@/lib/campaigns/vocabulary';
import { panelMetadata } from '@/lib/panel/metadata';
import { pageParam, statusParam } from '@/lib/validation/campaigns';
import { CampaignTable } from '@/components/admin-campaigns/campaign-table';
import { Filters } from '@/components/admin-ops/filters';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'campaigns' }, ({ t }) => t('adminCampaigns.list.title'));

/** Every client's campaigns, newest first, for the people who run them and the people who fund them. */
export default async function AdminCampaignsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/campaigns', ['campaign_manager', 'finance']);
  await upkeep();
  const status = statusParam(query('status') ?? undefined);
  const page = pageParam(query('page') ?? undefined);
  const [campaigns, inReview, approved, overview] = await Promise.all([
    listCampaigns({ status, page }),
    countCampaigns({ statuses: ['in_review'] }),
    countCampaigns({ statuses: ['approved'] }),
    // Already read by the menu beside every page; its running campaigns carry their spending.
    operations(),
  ]);
  const t = await getTranslations('adminCampaigns.list');
  const ts = await getTranslations('campaigns.status');
  const create = agencyHas(context, ['campaign_manager']) ? (
    <Link href="/admin/campaigns/new" className={buttonClass()}>
      <Icon name="plus" />
      {t('new')}
    </Link>
  ) : undefined;
  const filtered = status !== undefined || page > 1;

  return (
    <PanelShell context={context} panel="admin" current="campaigns">
      <PageHeader title={t('title')} lead={`${t('stageTitle', { count: inReview })}. ${t('stageApproved', { count: approved })}`} action={create} />
      <div className="flex min-w-0 flex-col gap-3">
        <Filters
          label={t('filter')}
          pathname="/admin/campaigns"
          param="status"
          current={status}
          options={[{ value: undefined, label: t('all') }, ...campaignStatuses.map((value) => ({ value, label: ts(value), count: value === 'in_review' ? inReview : value === 'approved' ? approved : undefined }))]}
        />
        {campaigns.rows.length > 0 ? (
          <div className={surfaceClass}>
            <CampaignTable rows={campaigns.rows} running={overview?.running ?? []} locale={locale} />
          </div>
        ) : filtered ? (
          <EmptyState
            icon="megaphone"
            title={t('noneTitle')}
            body={t('noneBody')}
            action={
              <Link href="/admin/campaigns" className={buttonClass('secondary')}>
                {t('showAll')}
              </Link>
            }
          />
        ) : (
          <EmptyState icon="megaphone" title={t('emptyTitle')} body={t('emptyBody')} action={create} />
        )}
        <Pager pathname="/admin/campaigns" query={{ status }} page={campaigns.page} hasPrevious={campaigns.hasPrevious} hasNext={campaigns.hasNext} />
      </div>
    </PanelShell>
  );
}
