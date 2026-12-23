import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { ticketDetail } from '@/lib/support/data';
import { BackLink } from '@/components/campaigns/back-link';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { MyTicket } from '@/components/support/my-ticket';
import { TicketStatusChip } from '@/components/support/ticket-status-chip';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'clipper', section: 'support' }, async ({ params }) => {
  const ticket = await ticketDetail(params.id);
  return ticket && !ticket.agency ? ticket.subject : null;
});

export default async function ClipperTicketPage(props: PageProps<{ id: string }>) {
  const { locale, params, query } = await pageStart(props);
  const context = await requireClipper(`/clipper/support/${params.id}`);
  const ticket = await ticketDetail(params.id);
  // Only the person's own, and only on the side it was written from.
  if (!ticket || ticket.agency || ticket.org_id !== null) notFound();
  const t = await getTranslations('support.clipper');
  const tc = await getTranslations('support.categories');
  return (
    <PanelShell context={context} panel="clipper" current="support">
      <PageHeader
        eyebrow={ticket.category ? tc(ticket.category) : t('title')}
        title={<bdi>{ticket.subject}</bdi>}
        chip={<TicketStatusChip status={ticket.status} side="writer" />}
        action={<BackLink href="/clipper/support" label={t('back')} />}
      />
      <MyTicket ticket={ticket} done={query('done')} locale={locale} />
    </PanelShell>
  );
}
