import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import type { TicketMessage } from '@/lib/support/narrow';
import { FreeText } from '@/components/campaigns/long-text';
import { byDay, clock, nearDay, shortDay } from '@/components/notices/moments';
import { Tag } from '@/components/ui/chips';

/**
 * The messages of a ticket, oldest first, under their days. The reader's own side stands at the
 * end of the line and the other side at its start; who wrote each is said in words as well.
 */
export async function Conversation({ messages, side = 'writer', locale }: { messages: TicketMessage[]; /** Who reads: the person who asked, or the team that answers. */ side?: 'writer' | 'agency'; locale: Locale }) {
  const t = await getTranslations('support.conversation');
  return (
    <ol aria-label={t('title')} className="flex min-w-0 flex-col gap-4">
      {byDay(messages, (message) => message.at).flatMap(({ day, at, rows }) =>
        rows.map((message, index) => {
          const ours = message.from_agency === (side === 'agency');
          return (
            <li key={message.id} className="flex min-w-0 flex-col">
              {index === 0 ? (
                <p key={day} className="text-micro mb-3 self-center rounded-full bg-paper px-3 py-1 font-medium text-muted">
                  {nearDay(at, locale) ?? shortDay(at, locale)}
                </p>
              ) : null}
              <div className={`flex max-w-[min(88%,62ch)] min-w-0 flex-col gap-1 ${ours ? 'items-end self-end' : 'items-start self-start'}`}>
                <p className="text-micro flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
                  <bdi className="text-label font-semibold text-ink">{message.mine ? t('you') : (message.author ?? t('agency'))}</bdi>
                  <time dateTime={message.at} title={formatDateTime(message.at, locale)} className="num">
                    {clock(message.at)}
                  </time>
                  {message.internal ? <Tag>{t('internal')}</Tag> : null}
                </p>
                <div
                  className={`rounded-card px-4 py-2.5 ${ours ? 'rounded-se-chip' : 'rounded-ss-chip'} ${
                    message.internal ? 'border border-dashed border-muted/50 bg-surface' : ours ? 'bg-blue-100' : 'bg-paper ring-1 ring-line-soft'
                  }`}
                >
                  <FreeText text={message.body} />
                </div>
              </div>
            </li>
          );
        }),
      )}
    </ol>
  );
}
