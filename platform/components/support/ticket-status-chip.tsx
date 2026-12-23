import { getTranslations } from 'next-intl/server';
import { ticketTone, type TicketStatus } from '@/lib/support/vocabulary';
import { StatusChip } from '@/components/ui/status-chip';

/** Where a ticket stands, in the words of whoever reads: what is `open` waits for the agency. */
export async function TicketStatusChip({ status, side }: { status: TicketStatus; side: 'writer' | 'agency' }) {
  const t = await getTranslations('support.status');
  return <StatusChip tone={ticketTone[status]}>{t(`${side}.${status}`)}</StatusChip>;
}
