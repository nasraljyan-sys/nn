import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { openTickets, ticketsQueue } from '@/lib/support/data';
import { ticketShows } from '@/lib/support/vocabulary';
import { pageParam } from '@/lib/validation/campaigns';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { TicketQueue } from '@/components/support/ticket-queue';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'support' }, ({ t }) => t('support.queue.title'));

/** The tickets of clippers and clients: those waiting for the agency first, the longest wait on top. */
export default async function AdminSupportPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/support', ['community', 'campaign_manager']);
  const t = await getTranslations('support.queue');
  const show = ticketShows.find((value) => value === query('show')) ?? 'open';
  const mine = query('mine') === 'yes';
  const page = pageParam(query('page') ?? undefined);
  const [tickets, waiting] = await Promise.all([ticketsQueue({ show, mine, page }), openTickets()]);
  const shown = show === 'open' ? undefined : show;
  const whose = mine ? 'yes' : undefined;
  return (
    <PanelShell context={context} panel="admin" current="support">
      <PageHeader title={t('title')} lead={`${t('stage', { count: waiting, shown: formatCount(waiting) })}. ${t('stageLead')}`} />
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-8 gap-y-1">
        <FilterLinks
          label={t('show')}
          pathname="/admin/support"
          param="show"
          current={shown}
          keep={{ mine: whose }}
          options={ticketShows.map((value) => ({ value: value === 'open' ? undefined : value, label: t(`shows.${value}`) }))}
        />
        <FilterLinks
          label={t('whose')}
          pathname="/admin/support"
          param="mine"
          current={whose}
          keep={{ show: shown }}
          options={[
            { value: undefined, label: t('everyone') },
            { value: 'yes', label: t('mine') },
          ]}
        />
      </div>
      {tickets.rows.length > 0 ? (
        <TicketQueue rows={tickets.rows} waiting={show === 'open'} locale={locale} />
      ) : (
        <div className={surfaceClass}>
          <EmptyState icon="support" title={t(`empty.${show}`)} body={t('emptyBody')} />
        </div>
      )}
      <Pager pathname="/admin/support" query={{ show: shown, mine: whose }} page={page} hasPrevious={tickets.hasPrevious} hasNext={tickets.hasNext} />
    </PanelShell>
  );
}
