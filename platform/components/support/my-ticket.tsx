import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { ticketStatusAction } from '@/lib/support/actions';
import type { Ticket } from '@/lib/support/narrow';
import { CommandButton } from '@/components/campaigns/command-button';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { surfaceClass } from '@/components/ui/card';
import { Conversation } from './conversation';
import { ReplyForm } from './reply-form';

/** One conversation, as the person who wrote it reads it. */
export async function MyTicket({ ticket, done, locale }: { ticket: Ticket; done: string | null; locale: Locale }) {
  const t = await getTranslations('support.ticket');
  const closed = ticket.status === 'closed';
  return (
    <>
      {ticket.messages.length === 1 ? <DoneAlert done={done} messages={{ sent: t('sent') }} /> : null}
      <section aria-labelledby="ticket-stage" className={`${surfaceClass} flex w-full max-w-[840px] flex-col`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line-soft px-4 py-3 md:px-5">
          <div className="min-w-0">
            <h2 id="ticket-stage" className="t-h4">
              {t(`stage.${ticket.status}`)}
            </h2>
            <p className="text-label text-muted">{t(`stage.${ticket.status}Lead`)}</p>
          </div>
          {closed || ticket.status === 'resolved' ? null : (
            <CommandButton action={ticketStatusAction} hidden={{ ticket_id: ticket.id, status: 'resolved' }} label={t('solved')} pending={t('saving')} variant="secondary" />
          )}
        </div>
        <div className="p-4 md:p-5">
          <Conversation messages={ticket.messages} locale={locale} />
        </div>
        {closed ? null : <ReplyForm ticketId={ticket.id} side="writer" />}
      </section>
    </>
  );
}
