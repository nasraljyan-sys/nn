import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { activeClients } from '@/lib/campaigns/people-data';
import { panelMetadata } from '@/lib/panel/metadata';
import { BackLink } from '@/components/campaigns/back-link';
import { DraftForm } from '@/components/campaigns/draft-form';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'campaigns' }, ({ t }) => t('adminCampaigns.new.title'));

/** A campaign the agency starts for a client (D3). `?client=<id>` arrives from that client's page. */
export default async function AdminNewCampaignPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/campaigns/new', ['campaign_manager']);
  const clients = await activeClients();
  const t = await getTranslations('adminCampaigns.new');
  const tp = await getTranslations('panel');
  // Only a client that is on the list can be chosen beforehand; anything else in the address says nothing.
  const selected = clients.find((client) => client.id === query('client'))?.id;

  return (
    <PanelShell context={context} panel="admin" current="campaigns">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} action={<BackLink href="/admin/campaigns" label={t('back')} />} />
      <Stage compact titleAs="h2" title={t('stageTitle')}>
        <p className="text-body max-w-[65ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      {clients.length > 0 ? (
        <Card title={t('cardTitle')}>
          <DraftForm
            mode="create"
            panel="admin"
            locale={locale}
            clients={clients.map((client) => ({ id: client.id, name: locale === 'en' && client.name_en?.trim() ? client.name_en : client.name_ar }))}
            selectedClient={selected}
          />
        </Card>
      ) : (
        <EmptyState
          icon="building"
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={
            <Link href="/admin/clients" className={buttonClass('secondary')}>
              {t('emptyAction')}
            </Link>
          }
        />
      )}
    </PanelShell>
  );
}
