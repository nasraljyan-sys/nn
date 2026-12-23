import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { countClients, listClients } from '@/lib/campaigns/people-data';
import { clientStatuses } from '@/lib/campaigns/vocabulary';
import { panelMetadata } from '@/lib/panel/metadata';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { ClientForm } from '@/components/admin-people/client-form';
import { ClientTable } from '@/components/admin-people/client-table';
import { textLinkClass } from '@/components/auth/auth-shell';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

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
  const tp = await getTranslations('panel');
  const ts = await getTranslations('campaigns.clientStatus');
  // A plain anchor: the same page, so the browser itself moves the focus with it.
  const add = (variant: 'primary' | 'secondary') => (
    <a href="#new" className={buttonClass(variant)}>
      <Icon name="plus" />
      {t('new')}
    </a>
  );
  const filtered = status !== undefined || page > 1;

  return (
    <PanelShell context={context} panel="admin" current="clients">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} action={add('primary')} />
      <Stage compact titleAs="h2" title={t('stageTitle', { count: active })}>
        {suspended > 0 ? <p className="text-body max-w-[60ch] text-blue-on">{t('stageSuspended', { count: suspended })}</p> : null}
      </Stage>
      <Card>
        <FilterLinks
          label={t('filter')}
          pathname="/admin/clients"
          param="status"
          current={status}
          options={[{ value: undefined, label: t('all') }, ...clientStatuses.map((value) => ({ value, label: ts(value) }))]}
        />
        <ClientTable
          rows={clients.rows}
          locale={locale}
          empty={
            filtered ? (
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
            )
          }
        />
        <Pager pathname="/admin/clients" query={{ status }} page={clients.page} hasPrevious={clients.hasPrevious} hasNext={clients.hasNext} />
      </Card>
      <section id="new" className="scroll-mt-24">
        <Card title={tf('title')} lead={tf('lead')}>
          <ClientForm locale={locale} />
          <div className="border-t border-line-soft pt-4">
            <p className="text-small max-w-[75ch] text-muted">
              {tf.rich('fromRequest', {
                requests: (chunks) => (
                  <Link href="/admin/requests" className={textLinkClass}>
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </div>
        </Card>
      </section>
    </PanelShell>
  );
}
