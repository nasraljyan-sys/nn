import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { pageParam } from '@/lib/validation/campaigns';
import { NoticesView } from '@/components/notices/notices-view';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { buttonClass } from '@/components/ui/button';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'notifications' }, ({ t }) => t('notices.title'));

export default async function AdminNotificationsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/notifications');
  const t = await getTranslations('notices');
  return (
    <PanelShell context={context} panel="admin" current="notifications">
      {/* As wide as the list, so that the button stands over its edge. */}
      <div className="flex w-full max-w-[960px] min-w-0 flex-col gap-4 md:gap-5">
        <PageHeader
          title={t('title')}
          lead={t('lead.admin')}
          action={
            context.agency_roles.includes('agency_owner') ? (
              <Link href="/admin/notifications/templates" className={buttonClass('secondary')}>
                {t('texts')}
              </Link>
            ) : undefined
          }
        />
        <NoticesView panel="admin" unread={query('show') === 'unread'} page={pageParam(query('page') ?? undefined)} locale={locale} />
      </div>
    </PanelShell>
  );
}
