import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { myTickets } from '@/lib/support/data';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { MyTickets } from '@/components/support/my-tickets';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'support' }, ({ t }) => t('support.clipper.title'));

/** The clipper's messages to the agency. Somebody still applying, or on hold, may write too. */
export default async function ClipperSupportPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper/support');
  const t = await getTranslations('support.clipper');
  const tp = await getTranslations('panel');
  const tickets = await myTickets(null);
  return (
    <PanelShell context={context} panel="clipper" current="support">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} lead={t('lead')} />
      <MyTickets tickets={tickets} orgId={null} base="/clipper/support" locale={locale} />
    </PanelShell>
  );
}
