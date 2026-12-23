import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { openTickets, ticketsQueue } from '@/lib/support/data';
import { ticketShows } from '@/lib/support/vocabulary';
import { pageParam } from '@/lib/validation/campaigns';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
import { TicketStatusChip } from '@/components/support/ticket-status-chip';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'support' }, ({ t }) => t('support.queue.title'));

/** The tickets of clippers and clients: those waiting for the agency first, the longest wait on top. */
export default async function AdminSupportPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/support', ['community', 'campaign_manager']);
  const t = await getTranslations('support.queue');
  const tc = await getTranslations('support.categories');
  const tp = await getTranslations('panel');
  const show = ticketShows.find((value) => value === query('show')) ?? 'open';
  const mine = query('mine') === 'yes';
  const page = pageParam(query('page') ?? undefined);
  const [tickets, waiting] = await Promise.all([ticketsQueue({ show, mine, page }), openTickets()]);
  const shown = show === 'open' ? undefined : show;
  const whose = mine ? 'yes' : undefined;
  return (
    <PanelShell context={context} panel="admin" current="support">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage', { count: waiting, shown: formatCount(waiting) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <div className="flex min-w-0 flex-wrap gap-x-8 gap-y-3">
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
      <Card>
        <DataTable
          caption={t('title')}
          rows={tickets.rows}
          rowKey={(row) => row.ticket_id}
          tableFrom="desk"
          empty={<EmptyState icon="support" title={t(`empty.${show}`)} body={t('emptyBody')} />}
          columns={[
            {
              key: 'subject',
              header: t('subject'),
              cell: (row) => (
                <span className="flex min-w-0 flex-col items-start text-start">
                  <Link href={`/admin/support/${row.ticket_id}`} className="inline-flex min-h-11 items-center font-semibold [overflow-wrap:anywhere] text-blue-700 underline-offset-4 hover:underline">
                    <bdi>{row.subject}</bdi>
                  </Link>
                  {row.category ? <span className="text-label text-muted">{tc(row.category)}</span> : null}
                </span>
              ),
            },
            {
              key: 'from',
              header: t('from'),
              cell: (row) => (
                <span className="flex flex-col">
                  <bdi>{row.writer_name}</bdi>
                  <span className="text-label text-muted">{row.client_ar ? <LocalText ar={row.client_ar} en={row.client_en} locale={locale} /> : t('clipper')}</span>
                </span>
              ),
            },
            {
              key: 'assigned',
              header: t('assigned'),
              cell: (row) => (row.assigned_to_me ? t('you') : row.assigned_name ? <bdi>{row.assigned_name}</bdi> : <span className="text-muted">{t('nobody')}</span>),
            },
            {
              key: 'since',
              header: t(show === 'open' ? 'since' : 'last'),
              cell: (row) => formatDateTime(show === 'open' ? (row.waiting_since ?? row.last_at) : row.last_at, locale),
            },
            { key: 'status', header: t('status'), cell: (row) => <TicketStatusChip status={row.status} side="agency" /> },
          ]}
        />
      </Card>
      <Pager pathname="/admin/support" query={{ show: shown, mine: whose }} page={page} hasPrevious={tickets.hasPrevious} hasNext={tickets.hasNext} />
    </PanelShell>
  );
}
