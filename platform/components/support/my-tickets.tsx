import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { MyTicket } from '@/lib/support/narrow';
import { Card } from '@/components/ui/card';
import { Stage } from '@/components/ui/stage';
import { TicketForm } from './ticket-form';
import { TicketStatusChip } from './ticket-status-chip';

/** Where a person writes to the agency and finds what they wrote before: the clipper's support, or a client's messages. */
export async function MyTickets({ tickets, orgId, base, locale }: { tickets: MyTicket[]; orgId: string | null; base: string; locale: Locale }) {
  const t = await getTranslations('support.mine');
  const tc = await getTranslations('support.categories');
  const answered = tickets.filter((ticket) => ticket.status === 'pending').length;
  const open = tickets.filter((ticket) => ticket.status === 'open').length;
  const stage = answered > 0 ? 'answered' : open > 0 ? 'open' : 'none';
  const count = stage === 'answered' ? answered : open;
  return (
    <>
      <Stage compact titleAs="h2" title={t(`stage.${stage}`, { count, shown: formatCount(count) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(`stage.${stage}Lead`)}</p>
      </Stage>
      {tickets.length > 0 ? (
        <Card title={t('list')}>
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {tickets.map((ticket) => (
              <li key={ticket.ticket_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                <span className="flex min-w-0 flex-col items-start">
                  <Link href={`${base}/${ticket.ticket_id}`} className="inline-flex min-h-11 items-center font-semibold [overflow-wrap:anywhere] text-blue-700 underline-offset-4 hover:underline">
                    <bdi>{ticket.subject}</bdi>
                  </Link>
                  <span className="text-label text-muted">
                    {ticket.category ? `${tc(ticket.category)} · ` : ''}
                    {t(ticket.last_from_agency ? 'lastAgency' : 'lastYou', { when: formatDateTime(ticket.last_at, locale) })}
                  </span>
                </span>
                <TicketStatusChip status={ticket.status} side="writer" />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Card title={t('write')} lead={t('writeLead')}>
        <TicketForm orgId={orgId} />
      </Card>
    </>
  );
}
