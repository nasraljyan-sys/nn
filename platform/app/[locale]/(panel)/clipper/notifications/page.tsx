import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { pageParam } from '@/lib/validation/campaigns';
import { NoticesView } from '@/components/notices/notices-view';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'notifications' }, ({ t }) => t('notices.title'));

export default async function ClipperNotificationsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/notifications');
  const t = await getTranslations('notices');
  const tp = await getTranslations('panel');
  return (
    <PanelShell context={context} panel="clipper" current="notifications">
      <PageHeader
        eyebrow={tp('clipper.eyebrow')}
        title={t('title')}
        lead={t('lead.clipper')}
      />
      <NoticesView panel="clipper" unread={query('show') === 'unread'} page={pageParam(query('page') ?? undefined)} locale={locale} />
    </PanelShell>
  );
}
