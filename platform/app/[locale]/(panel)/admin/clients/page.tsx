import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { countClients, listClients } from '@/lib/campaigns/people-data';
import { clientStatuses } from '@/lib/campaigns/vocabulary';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { Filters } from '@/components/admin-ops/filters';
import { ClientForm } from '@/components/admin-people/client-form';
import { ClientTable } from '@/components/admin-people/client-table';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card, surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'clients' }, ({ t }) => t('adminClients.list.title'));

/** The agency's clients, newest first, and the form that adds one. */
export default async function AdminClientsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/clients', ['campaign_manager']);
  const status = choiceParam(query('status') ?? undefined, clientStatuses);
  const page = pageParam(query('page') ?? undefined);
  const [clients, active, suspended] = await Promise.all([listClients({ status, page }), countClients('active'), countClients('suspended')]);
  const t = await getTranslations('adminClients.list');
  const tf = await getTranslations('adminClients.form');
  const ts = await getTranslations('campaigns.clientStatus');
  // A plain anchor: the same page, so the browser itself moves the focus with it.
  const add = (variant: 'primary' | 'secondary') => (
    <a href="#new" className={buttonClass(variant)}>
      <Icon name="plus" />
      {t('new')}
    </a>
  );
  const filtered = status !== undefined || page > 1;
  const standing = `${t('stageTitle', { count: active })}${suspended > 0 ? `. ${t('stageSuspended', { count: suspended })}` : '.'}`;

  return (
    <PanelShell context={context} panel="admin" current="clients">
      {/* Beside the list on wide screens the form is in sight: the way to it is for the narrower ones. */}
      <PageHeader title={t('title')} lead={standing} action={<span className="desk:hidden">{add('primary')}</span>} />
      <div className="grid min-w-0 items-start gap-x-5 gap-y-4 desk:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-3">
          <Filters
            label={t('filter')}
            pathname="/admin/clients"
            param="status"
            current={status}
            options={[{ value: undefined, label: t('all'), count: active + suspended }, ...clientStatuses.map((value) => ({ value, label: ts(value), count: value === 'active' ? active : suspended }))]}
          />
          {clients.rows.length > 0 ? (
            <div className={surfaceClass}>
              <ClientTable rows={clients.rows} locale={locale} />
            </div>
          ) : filtered ? (
            <EmptyState
              icon="building"
              title={t('noneTitle')}
              body={t('noneBody')}
              action={
                <Link href="/admin/clients" className={buttonClass('secondary')}>
                  {t('showAll')}
                </Link>
              }
            />
          ) : (
            <EmptyState icon="building" title={t('emptyTitle')} body={t('emptyBody')} action={add('secondary')} />
          )}
          <Pager pathname="/admin/clients" query={{ status }} page={clients.page} hasPrevious={clients.hasPrevious} hasNext={clients.hasNext} />
        </div>
        <section id="new" className="min-w-0 scroll-mt-24">
          <Card title={tf('title')} lead={tf('lead')}>
            <ClientForm locale={locale} narrow />
            <p className="text-label max-w-[75ch] border-t border-line-soft pt-3 text-muted">
              {tf.rich('fromRequest', {
                requests: (chunks) => (
                  <Link href="/admin/requests" className={textLinkClass}>
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </Card>
        </section>
      </div>
    </PanelShell>
  );
}
