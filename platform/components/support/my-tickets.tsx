import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { MyTicket } from '@/lib/support/narrow';
import { Card, surfaceClass } from '@/components/ui/card';
import { TicketForm } from './ticket-form';
import { TicketStatusChip } from './ticket-status-chip';

/** Where a person writes to the agency and finds what they wrote before: the clipper's support, or a client's messages. */
export async function MyTickets({ tickets, orgId, base, locale }: { tickets: MyTicket[]; orgId: string | null; base: string; locale: Locale }) {
  const t = await getTranslations('support.mine');
  const tc = await getTranslations('support.categories');
  const answered = tickets.filter((ticket) => ticket.status === 'pending').length;
  const open = tickets.filter((ticket) => ticket.status === 'open').length;
  const stage = answered > 0 ? 'answered' : open > 0 ? 'open' : null;
  const count = stage === 'answered' ? answered : open;
  return (
    <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_400px] desk:items-start">
      {tickets.length > 0 ? (
        <section aria-labelledby="my-tickets" className={surfaceClass}>
          <div className="border-b border-line-soft px-4 py-3.5 md:px-5">
            <h2 id="my-tickets" className="t-h4">
              {stage ? t(`stage.${stage}`, { count, shown: formatCount(count) }) : t('list')}
            </h2>
            {stage ? <p className="text-label text-muted">{t(`stage.${stage}Lead`)}</p> : null}
          </div>
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {tickets.map((ticket) => (
              <li key={ticket.ticket_id} className="relative flex min-w-0 items-start justify-between gap-3 px-4 py-3 transition-colors duration-100 last:rounded-b-card hover:bg-paper md:px-5">
                <span className="flex min-w-0 flex-col">
                  {/* The whole row leads to the conversation; its name is the subject. */}
                  <Link href={`${base}/${ticket.ticket_id}`} className="text-body min-h-6 leading-snug font-semibold [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-['']">
                    <bdi>{ticket.subject}</bdi>
                  </Link>
                  <span className="text-label text-muted">
                    {ticket.category ? `${tc(ticket.category)} · ` : ''}
                    {t(ticket.last_from_agency ? 'lastAgency' : 'lastYou', { when: formatDateTime(ticket.last_at, locale) })}
                  </span>
                </span>
                <span className="shrink-0">
                  <TicketStatusChip status={ticket.status} side="writer" />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <Card title={t('write')} lead={t('writeLead')} className={tickets.length > 0 ? '' : 'desk:max-w-[760px]'}>
        <TicketForm orgId={orgId} compact={tickets.length > 0} />
      </Card>
    </div>
  );
}
