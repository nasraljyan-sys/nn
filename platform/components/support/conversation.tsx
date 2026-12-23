import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import type { TicketMessage } from '@/lib/support/narrow';
import { FreeText } from '@/components/campaigns/long-text';
import { StatusChip } from '@/components/ui/status-chip';

const surfaceOf = (message: TicketMessage) =>
  message.internal ? 'border-dashed border-line bg-surface' : message.from_agency ? 'border-transparent bg-blue-100' : 'border-transparent bg-line-soft';

/** The messages of a ticket, oldest first. Who wrote each is said in words, not by its colour alone. */
export async function Conversation({ messages, locale }: { messages: TicketMessage[]; locale: Locale }) {
  const t = await getTranslations('support.conversation');
  return (
    <ol aria-label={t('title')} className="flex min-w-0 flex-col gap-3">
      {messages.map((message) => (
        <li
          key={message.id}
          className={`flex w-full max-w-[72ch] min-w-0 flex-col gap-1.5 rounded-control border p-4 ${message.mine ? 'self-end' : 'self-start'} ${surfaceOf(message)}`}
        >
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-small font-bold">
              <bdi>{message.mine ? t('you') : (message.author ?? t('agency'))}</bdi>
            </span>
            {message.internal ? <StatusChip tone="mute">{t('internal')}</StatusChip> : null}
            <span className="text-label text-muted">{formatDateTime(message.at, locale)}</span>
          </p>
          <FreeText text={message.body} />
        </li>
      ))}
    </ol>
  );
}
