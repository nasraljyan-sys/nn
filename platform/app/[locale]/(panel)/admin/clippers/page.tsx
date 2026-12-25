import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { listClippers, pendingApplications } from '@/lib/campaigns/people-data';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { Filters } from '@/components/admin-ops/filters';
import { ApplicationItem } from '@/components/admin-people/application-item';
import { ClipperTable } from '@/components/admin-people/clipper-table';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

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
  const ts = await getTranslations('campaigns.clipperStatus');
  const cut = applications.length >= MOST_APPLICATIONS;
  const filtered = status !== undefined || page > 1;

  return (
    <PanelShell context={context} panel="admin" current="clippers">
      <PageHeader
        title={t('stage.title')}
        lead={
          applications.length === 0
            ? `${t('empty.applicationsTitle')}. ${t('empty.applicationsBody')}`
            : `${cut ? t('stage.many', { count: MOST_APPLICATIONS }) : t('stage.waiting', { count: applications.length })}. ${t('stage.next')}`
        }
      />
      {applications.length > 0 ? (
        <section id="applications" aria-labelledby="applications-title" className="flex min-w-0 scroll-mt-24 flex-col gap-2">
          <div className="flex flex-col">
            <h2 id="applications-title" className="t-h4">
              {t('applications.title')}
            </h2>
            <p className="text-label text-muted">
              {t('applications.lead')} {cut ? t('applications.cut', { count: MOST_APPLICATIONS }) : null}
            </p>
          </div>
          <ul className={`flex flex-col divide-y divide-line-soft ${surfaceClass}`}>
            {applications.map((application) => (
              <ApplicationItem key={application.id} application={application} locale={locale} />
            ))}
          </ul>
        </section>
      ) : null}
      <section id="clippers" aria-labelledby="clippers-title" className="flex min-w-0 scroll-mt-24 flex-col gap-2">
        <div className="flex flex-col">
          <h2 id="clippers-title" className="t-h4">
            {t('clippers.title')}
          </h2>
          <p className="text-label text-muted">{t('clippers.lead')}</p>
        </div>
        <Filters
          label={t('clippers.filter')}
          pathname="/admin/clippers"
          param="status"
          current={status}
          options={[{ value: undefined, label: t('clippers.all') }, ...statuses.map((value) => ({ value, label: ts(value) }))]}
        />
        {clippers.rows.length > 0 ? (
          <div className={`px-4 py-3.5 md:px-5 md:py-1 ${surfaceClass}`}>
            <ClipperTable rows={clippers.rows} canSuspend={agencyHas(context, ['campaign_manager'])} locale={locale} />
          </div>
        ) : filtered ? (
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
        )}
        <Pager pathname="/admin/clippers" query={{ status }} page={clippers.page} hasPrevious={clippers.hasPrevious} hasNext={clippers.hasNext} anchor="clippers" />
      </section>
    </PanelShell>
  );
}
