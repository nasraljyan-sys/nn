import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import type { QueuedTicket } from '@/lib/support/narrow';
import { LocalText } from '@/components/campaigns/long-text';
import { WaitedSince } from '@/components/clips/time-left';
import { QueueHead } from '@/components/finance/queue-parts';
import { surfaceClass } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { TicketStatusChip } from './ticket-status-chip';

const grid = 'desk:grid-cols-[minmax(0,1.7fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_132px_20px] desk:gap-x-5';

/** The team's inbox: what each message is about, who wrote it, who holds it and since when it waits. */
export async function TicketQueue({ rows, waiting, locale }: { rows: QueuedTicket[]; /** The rows wait for the team: the time is the wait, not the last message. */ waiting: boolean; locale: Locale }) {
  const t = await getTranslations('support.queue');
  const tc = await getTranslations('support.categories');
  return (
    <section aria-label={t('title')} className={surfaceClass}>
      <QueueHead className={grid} names={[t('subject'), t('from'), t('assigned'), t(waiting ? 'since' : 'last'), t('status')]} />
      <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
        {rows.map((row) => (
          <li
            key={row.ticket_id}
            className={`text-small relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3.5 transition-colors duration-100 last:rounded-b-card hover:bg-paper md:px-5 desk:py-3 ${grid}`}
          >
            <span className="flex min-w-0 flex-col">
              {/* The whole row leads to the conversation; its name is the subject. */}
              <Link href={`/admin/support/${row.ticket_id}`} className="text-body leading-snug font-semibold [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-['']">
                <bdi>{row.subject}</bdi>
              </Link>
              {row.category ? <span className="text-label text-muted">{tc(row.category)}</span> : null}
            </span>
            <span className="flex min-w-0 flex-col max-desk:order-3 max-desk:col-span-2 max-desk:flex-row max-desk:flex-wrap max-desk:gap-x-1.5">
              <span className="sr-only">{t('from')}</span>
              <span className="font-medium [overflow-wrap:anywhere]">
                <bdi>{row.writer_name}</bdi>
              </span>
              <span className="text-label text-muted">
                <span aria-hidden="true" className="desk:hidden">
                  ·{' '}
                </span>
                {row.client_ar ? <LocalText ar={row.client_ar} en={row.client_en} locale={locale} /> : t('clipper')}
              </span>
            </span>
            <span className="min-w-0 max-desk:order-5 max-desk:text-label max-desk:text-end">
              <span className={row.assigned_to_me ? 'font-medium' : 'text-muted'}>
                <span className={row.assigned_to_me || row.assigned_name ? 'desk:sr-only' : 'sr-only'}>{t('assigned')} </span>
                {row.assigned_to_me ? t('you') : row.assigned_name ? <bdi>{row.assigned_name}</bdi> : t('nobody')}
              </span>
            </span>
            <span className="min-w-0 max-desk:order-4 max-desk:text-label">
              <span className="sr-only">{t(waiting ? 'since' : 'last')} </span>
              {waiting ? (
                <span className="flex flex-col max-desk:flex-row max-desk:flex-wrap max-desk:gap-x-1.5">
                  <span className="font-medium">
                    <WaitedSince since={row.waiting_since ?? row.last_at} locale={locale} />
                  </span>
                  <span className="text-micro text-muted max-desk:leading-5">{formatDateTime(row.waiting_since ?? row.last_at, locale)}</span>
                </span>
              ) : (
                <time dateTime={row.last_at} className="text-muted">
                  {formatDateTime(row.last_at, locale)}
                </time>
              )}
            </span>
            <span className="max-desk:order-2 max-desk:self-start max-desk:justify-self-end">
              <TicketStatusChip status={row.status} side="agency" />
            </span>
            <Icon name="chevron" className="size-5 text-muted max-desk:hidden ltr:-rotate-90 rtl:rotate-90" />
          </li>
        ))}
      </ul>
    </section>
  );
}
