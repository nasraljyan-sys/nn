import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { listInquiries } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { RequestInbox } from '@/components/admin-people/request-inbox';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'requests' }, ({ t }) => t('requests.title'));

/**
 * Campaign requests and messages sent from the public site. The people who follow them
 * up — the owner, campaign managers and community — see them here and record the outcome.
 */
export default async function AdminRequestsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/requests', ['campaign_manager', 'community']);
  const t = await getTranslations('requests');
  const rows = await listInquiries();
  const waiting = rows.filter((row) => row.status === 'new').length;

  return (
    <PanelShell context={context} panel="admin" current="requests">
      <PageHeader title={t('title')} lead={`${t('stageTitle', { count: waiting })}. ${t('stageLead')}`} />
      {rows.length === 0 ? (
        <EmptyState
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={
            <Link href="/join/advertiser" className={buttonClass('secondary')}>
              {t('emptyAction')}
            </Link>
          }
        />
      ) : (
        <RequestInbox rows={rows} locale={locale} />
      )}
    </PanelShell>
  );
}
