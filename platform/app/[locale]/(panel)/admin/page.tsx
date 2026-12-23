import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { countNewInquiries } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { navOf } from '@/lib/panel/nav';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: '' }, ({ t }) => t('panel.admin.home.title'));

export default async function AdminHomePage(props: PageProps) {
  await pageStart(props);
  const context = await requireAgency('/admin');
  const t = await getTranslations('panel');
  const tr = await getTranslations('roles');
  const followsRequests = navOf('admin', context).some((item) => item.key === 'requests');
  const waiting = followsRequests ? await countNewInquiries() : 0;

  return (
    <PanelShell context={context} panel="admin" current="">
      <PageHeader eyebrow={t('admin.eyebrow')} title={t('admin.home.title')} />
      <Stage compact titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
        <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
          {context.agency_roles.map((role) => (
            <li key={role}>
              <StatusChip tone="info">{tr(role)}</StatusChip>
            </li>
          ))}
        </ul>
        {followsRequests && waiting > 0 ? (
          <>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="num t-stat-xl">{waiting}</span>
              <span className="text-body text-blue-on">{t('admin.home.stageRequests')}</span>
            </p>
            <div>
              <Link href="/admin/requests" className={buttonClass('on-stage')}>
                {t('admin.home.openRequests')}
              </Link>
            </div>
          </>
        ) : (
          <p className="text-body max-w-[60ch] text-blue-on">{t('admin.home.stageNone')}</p>
        )}
      </Stage>
      <EmptyState icon="grid" title={t('admin.home.emptyTitle')} body={t('admin.home.emptyBody')} />
    </PanelShell>
  );
}
