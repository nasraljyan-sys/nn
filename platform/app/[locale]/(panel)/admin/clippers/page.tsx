import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { listClippers, pendingApplications } from '@/lib/campaigns/people-data';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { ApplicationItem } from '@/components/admin-people/application-item';
import { ClipperTable } from '@/components/admin-people/clipper-table';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LaterNote } from '@/components/campaigns/later-note';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

/** The filters, in the order the agency looks for people. */
const statuses = ['approved', 'suspended', 'applied', 'banned'] as const;

/** The database gives this many waiting applications at most, the oldest first. */
const MOST_APPLICATIONS = 200;

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'clippers' }, ({ t }) => t('adminClippers.stage.title'));

/** Applications to join the network, and the clippers already in it. */
export default async function AdminClippersPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/clippers', ['community', 'campaign_manager']);
  const status = choiceParam(query('status') ?? undefined, statuses);
  const page = pageParam(query('page') ?? undefined);
  const [applications, clippers] = await Promise.all([pendingApplications(), listClippers({ status, page })]);
  const t = await getTranslations('adminClippers');
  const tp = await getTranslations('panel');
  const ts = await getTranslations('campaigns.clipperStatus');
  const cut = applications.length >= MOST_APPLICATIONS;
  const filtered = status !== undefined || page > 1;

  return (
    <PanelShell context={context} panel="admin" current="clippers">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('stage.title')} lead={t('stage.lead')} />
      <Stage compact titleAs="h2" title={cut ? t('stage.many', { count: MOST_APPLICATIONS }) : t('stage.waiting', { count: applications.length })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(applications.length > 0 ? 'stage.next' : 'stage.none')}</p>
      </Stage>
      <section id="applications" className="scroll-mt-24">
        <Card title={t('applications.title')} lead={applications.length > 0 ? t('applications.lead') : undefined}>
          {cut ? <p className="text-small text-muted">{t('applications.cut', { count: MOST_APPLICATIONS })}</p> : null}
          {applications.length > 0 ? (
            <ul className="flex flex-col gap-4">
              {applications.map((application) => (
                <ApplicationItem key={application.id} application={application} locale={locale} />
              ))}
            </ul>
          ) : (
            <EmptyState icon="inbox" level={3} title={t('empty.applicationsTitle')} body={t('empty.applicationsBody')} />
          )}
        </Card>
      </section>
      <section id="clippers" className="scroll-mt-24">
        <Card title={t('clippers.title')} lead={t('clippers.lead')}>
          <FilterLinks
            label={t('clippers.filter')}
            pathname="/admin/clippers"
            param="status"
            current={status}
            options={[{ value: undefined, label: t('clippers.all') }, ...statuses.map((value) => ({ value, label: ts(value) }))]}
          />
          <ClipperTable
            rows={clippers.rows}
            canSuspend={agencyHas(context, ['campaign_manager'])}
            locale={locale}
            empty={
              filtered ? (
                <EmptyState
                  icon="users"
                  level={3}
                  title={t('empty.noneTitle')}
                  body={t('empty.noneBody')}
                  action={
                    <Link href="/admin/clippers" className={buttonClass('secondary')}>
                      {t('empty.showAll')}
                    </Link>
                  }
                />
              ) : (
                <EmptyState icon="users" level={3} title={t('empty.clippersTitle')} body={t('empty.clippersBody')} />
              )
            }
          />
          <Pager pathname="/admin/clippers" query={{ status }} page={clippers.page} hasPrevious={clippers.hasPrevious} hasNext={clippers.hasNext} anchor="clippers" />
          <LaterNote items={['clipper_detail']} />
        </Card>
      </section>
    </PanelShell>
  );
}
