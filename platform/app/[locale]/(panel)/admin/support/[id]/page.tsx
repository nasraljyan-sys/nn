import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { ticketStatusAction } from '@/lib/support/actions';
import { supportStaff, ticketDetail } from '@/lib/support/data';
import { textLinkClass } from '@/components/auth/auth-shell';
import { BackLink } from '@/components/campaigns/back-link';
import { CommandButton } from '@/components/campaigns/command-button';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { LocalText } from '@/components/campaigns/long-text';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { AssignForm } from '@/components/support/assign-form';
import { Conversation } from '@/components/support/conversation';
import { ReplyForm } from '@/components/support/reply-form';
import { TicketStatusChip } from '@/components/support/ticket-status-chip';
import { Card, surfaceClass } from '@/components/ui/card';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'support' }, async ({ params }) => {
  const ticket = await ticketDetail(params.id);
  return ticket?.agency ? ticket.subject : null;
});

/** One ticket as the team answers it, with its notes and who holds it. */
export default async function AdminTicketPage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const context = await requireAgency(`/admin/support/${params.id}`, ['community', 'campaign_manager']);
  const [ticket, staff] = await Promise.all([ticketDetail(params.id), supportStaff()]);
  // Somebody's own ticket is answered by a colleague, and read in their own panel.
  if (!ticket?.agency) notFound();
  const { agency } = ticket;
  const t = await getTranslations('support.ticket');
  const tc = await getTranslations('support.categories');
  const closed = ticket.status === 'closed';
  const hidden = { ticket_id: ticket.id };
  const about: Definition[] = [
    {
      label: t('writer'),
      value: agency.is_clipper ? (
        <Link href={`/admin/clippers/${agency.writer_id}`} className={textLinkClass}>
          <bdi>{agency.writer}</bdi>
        </Link>
      ) : (
        <bdi>{agency.writer}</bdi>
      ),
    },
  ];
  if (agency.client_ar && ticket.org_id) {
    const name = <LocalText ar={agency.client_ar} en={agency.client_en} locale={locale} />;
    about.push({
      label: t('client'),
      value: agencyHas(context, ['campaign_manager']) ? (
        <Link href={`/admin/clients/${ticket.org_id}`} className={textLinkClass}>
          {name}
        </Link>
      ) : (
        name
      ),
    });
  }
  if (ticket.campaign) about.push({ label: t('campaign'), value: <LocalText ar={ticket.campaign.title_ar} en={ticket.campaign.title_en} locale={locale} />, note: <bdi dir="ltr">{ticket.campaign.code}</bdi> });
  about.push({ label: t('since'), value: formatDateTime(ticket.created_at, locale) });
  return (
    <PanelShell context={context} panel="admin" current="support">
      <PageHeader
        title={<bdi>{ticket.subject}</bdi>}
        chip={<TicketStatusChip status={ticket.status} side="agency" />}
        lead={
          <>
            {ticket.category ? `${tc(ticket.category)} · ` : ''}
            {agency.assigned_name ? t('heldBy', { name: agency.assigned_name }) : t('heldByNobody')}
          </>
        }
        action={<BackLink href="/admin/support" label={t('back')} />}
      />
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_340px] desk:items-start">
        <section aria-labelledby="conversation" className={`${surfaceClass} flex flex-col`}>
          <h2 id="conversation" className="t-h4 border-b border-line-soft px-4 py-3 md:px-5">
            {t('conversation')}
          </h2>
          <div className="p-4 md:p-5">
            <Conversation messages={ticket.messages} side="agency" locale={locale} />
          </div>
          <ReplyForm key={String(closed)} ticketId={ticket.id} side="agency" noteOnly={closed} />
        </section>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          {closed ? null : (
            <Card title={t('handling')}>
              <AssignForm ticketId={ticket.id} current={agency.assigned_to} staff={staff.filter((member) => member.user_id !== agency.writer_id)} />
              <div className="flex flex-wrap items-start gap-2">
                {ticket.status === 'resolved' ? null : <CommandButton action={ticketStatusAction} hidden={{ ...hidden, status: 'resolved' }} label={t('markSolved')} pending={t('saving')} variant="secondary" />}
                <CommandButton
                  action={ticketStatusAction}
                  hidden={{ ...hidden, status: 'closed' }}
                  label={t('close')}
                  pending={t('saving')}
                  variant="text"
                  confirm={{ question: t('closeAsk'), yes: t('closeYes'), no: t('closeNo') }}
                />
              </div>
            </Card>
          )}
          <Card title={t('about')}>
            <DefinitionList items={about} />
          </Card>
        </div>
      </div>
    </PanelShell>
  );
}
