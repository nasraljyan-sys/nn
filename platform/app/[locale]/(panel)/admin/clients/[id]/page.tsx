import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { countCampaigns, listCampaigns } from '@/lib/campaigns/data';
import { client as clientOf, clientName } from '@/lib/campaigns/people-data';
import { formatDate } from '@/lib/format';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { brandPermissions, brandRoles } from '@/lib/validation/auth';
import { isUuid, pageParam } from '@/lib/validation/campaigns';
import { ClientCampaigns } from '@/components/admin-people/client-campaigns';
import { ClientForm } from '@/components/admin-people/client-form';
import { ClientState } from '@/components/admin-people/client-state';
import { BackLink } from '@/components/campaigns/back-link';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { ClientStatusChip } from '@/components/campaigns/status-chips';
import { TeamSection } from '@/components/team/team-section';
import { buttonClass } from '@/components/ui/button';
import { Card, surfaceClass } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'clients' }, async ({ locale, params }) => namedIn(locale, isUuid(params.id) ? await clientName(params.id) : null));

/** One client: its details, its people, its campaigns, and whether its account is on hold. */
export default async function AdminClientPage(props: PageProps<{ id: string }>) {
  const { locale, params, query } = await pageStart(props);
  const id = params.id;
  const context = await requireAgency(`/admin/clients/${id}`, ['campaign_manager']);
  if (!isUuid(id)) notFound();
  const client = await clientOf(id);
  if (!client) notFound();
  const [campaigns, total] = await Promise.all([listCampaigns({ orgId: id, page: pageParam(query('page') ?? undefined) }), countCampaigns({ orgId: id })]);

  // While a client is on hold the database refuses every change to its team and any new campaign.
  const active = client.status === 'active';
  const t = await getTranslations('adminClients');
  const newCampaign = active ? (
    <Link href={`/admin/campaigns/new?client=${id}`} className={buttonClass()}>
      <Icon name="plus" />
      {t('campaigns.new')}
    </Link>
  ) : null;

  return (
    <PanelShell context={context} panel="admin" current="clients">
      <PageHeader
        title={<LocalText ar={client.name_ar} en={client.name_en} locale={locale} />}
        chip={
          <>
            <ClientStatusChip status={client.status} />
            {client.is_demo ? <DemoChip /> : null}
          </>
        }
        lead={
          <>
            {t('page.stageCampaigns', { count: total })} · {t('page.added')} <span className="whitespace-nowrap">{formatDate(client.created_at, locale)}</span>
            {active ? null : <span className="block">{t('page.stageSuspended')}</span>}
          </>
        }
        action={<BackLink href="/admin/clients" label={t('page.back')} />}
      />
      <DoneAlert done={active ? query('done') : null} messages={{ created: t('done.created') }} />
      <div className="grid min-w-0 items-start gap-4 desk:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section id="campaigns" aria-labelledby="campaigns-title" className={`scroll-mt-24 ${surfaceClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 md:px-5">
              <h2 id="campaigns-title" className="t-h4">
                {t('campaigns.title')}
              </h2>
              {newCampaign}
            </div>
            {campaigns.rows.length > 0 ? (
              <ClientCampaigns rows={campaigns.rows} locale={locale} />
            ) : (
              <div className="border-t border-line-soft px-4 py-4 md:px-5">
                <p className="text-small max-w-[65ch] text-muted">{total > 0 ? t('campaigns.noneTitle') : t(active ? 'campaigns.emptyBody' : 'campaigns.emptyClosed')}</p>
              </div>
            )}
            {campaigns.hasPrevious || campaigns.hasNext ? (
              <div className="border-t border-line-soft px-4 py-3 md:px-5">
                <Pager pathname={`/admin/clients/${id}`} query={{}} page={campaigns.page} hasPrevious={campaigns.hasPrevious} hasNext={campaigns.hasNext} anchor="campaigns" />
              </div>
            ) : null}
          </section>
          <section id="team" aria-labelledby="team-title" className="flex min-w-0 scroll-mt-24 flex-col gap-3 pt-2">
            <div className="flex flex-col gap-0.5">
              <h2 id="team-title" className="t-h3">
                {t('team.title')}
              </h2>
              <p className="text-small max-w-[75ch] text-muted">{t(active ? 'team.lead' : 'team.closed')}</p>
            </div>
            <TeamSection
              orgId={id}
              kind="brand"
              selfId={context.user_id}
              canEdit={active}
              canInvite={active}
              inviteRoles={brandRoles}
              invitePermissions={brandPermissions}
              membersEmpty={t(active ? 'team.empty' : 'team.emptyClosed')}
            />
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <section id="details" className="min-w-0 scroll-mt-24">
            <Card title={t('page.details')} lead={t('page.detailsLead')}>
              <ClientForm
                narrow
                locale={locale}
                client={{
                  id,
                  name_ar: client.name_ar,
                  name_en: client.name_en,
                  commercial_reg: client.commercial_reg,
                  vat_number: client.vat_number,
                  billing_email: client.billing_email,
                }}
              />
            </Card>
          </section>
          <ClientState client={{ id, status: client.status }} />
        </div>
      </div>
    </PanelShell>
  );
}
