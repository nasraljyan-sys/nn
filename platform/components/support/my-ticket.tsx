import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { ticketStatusAction } from '@/lib/support/actions';
import type { Ticket } from '@/lib/support/narrow';
import { CommandButton } from '@/components/campaigns/command-button';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { Card } from '@/components/ui/card';
import { Stage } from '@/components/ui/stage';
import { Conversation } from './conversation';
import { ReplyForm } from './reply-form';

/** One conversation, as the person who wrote it reads it. */
export async function MyTicket({ ticket, done, locale }: { ticket: Ticket; done: string | null; locale: Locale }) {
  const t = await getTranslations('support.ticket');
  return (
    <>
      {ticket.messages.length === 1 ? <DoneAlert done={done} messages={{ sent: t('sent') }} /> : null}
      <Stage compact titleAs="h2" title={t(`stage.${ticket.status}`)}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(`stage.${ticket.status}Lead`)}</p>
      </Stage>
      <Card title={t('conversation')}>
        <Conversation messages={ticket.messages} locale={locale} />
      </Card>
      {ticket.status === 'closed' ? null : (
        <Card title={t('replyTitle')}>
          <ReplyForm ticketId={ticket.id} side="writer" />
          {ticket.status === 'resolved' ? null : (
            <CommandButton action={ticketStatusAction} hidden={{ ticket_id: ticket.id, status: 'resolved' }} label={t('solved')} pending={t('saving')} variant="text" />
          )}
        </Card>
      )}
    </>
  );
}
