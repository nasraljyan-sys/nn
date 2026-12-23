import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { countCampaigns, listCampaigns } from '@/lib/campaigns/data';
import { client as clientOf, clientName } from '@/lib/campaigns/people-data';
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
import { buttonClass, type ButtonVariant } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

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
  const tp = await getTranslations('panel');
  const ts = await getTranslations('campaigns.clientStatus');
  const newCampaign = (variant: ButtonVariant) =>
    active ? (
      <Link href={`/admin/campaigns/new?client=${id}`} className={buttonClass(variant)}>
        <Icon name="plus" />
        {t('campaigns.new')}
      </Link>
    ) : null;

  return (
    <PanelShell context={context} panel="admin" current="clients">
      <PageHeader
        eyebrow={tp('admin.sections.clients.nav')}
        title={<LocalText ar={client.name_ar} en={client.name_en} locale={locale} />}
        chip={
          <>
            <ClientStatusChip status={client.status} />
            {client.is_demo ? <DemoChip /> : null}
          </>
        }
        action={<BackLink href="/admin/clients" label={t('page.back')} />}
      />
      <DoneAlert done={active ? query('done') : null} messages={{ created: t('done.created') }} />
      <Stage compact titleAs="h2" eyebrow={t('page.stageEyebrow')} title={ts(client.status)}>
        <p className="text-body font-semibold">{t('page.stageCampaigns', { count: total })}</p>
        {active ? <div>{newCampaign('on-stage')}</div> : <p className="text-body max-w-[65ch] text-blue-on">{t('page.stageSuspended')}</p>}
      </Stage>
      <section id="details" className="scroll-mt-24">
        <Card title={t('page.details')} lead={t('page.detailsLead')}>
          <ClientForm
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
      <section id="team" aria-labelledby="team-title" className="flex min-w-0 scroll-mt-24 flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id="team-title" className="t-h2">
            {t('team.title')}
          </h2>
          <p className="text-body max-w-[65ch] text-muted">{t(active ? 'team.lead' : 'team.closed')}</p>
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
      <section id="campaigns" className="scroll-mt-24">
        <Card title={t('campaigns.title')}>
          <ClientCampaigns
            rows={campaigns.rows}
            locale={locale}
            empty={
              total > 0 ? (
                <EmptyState icon="megaphone" level={3} title={t('campaigns.noneTitle')} />
              ) : (
                <EmptyState icon="megaphone" level={3} title={t('campaigns.emptyTitle')} body={t(active ? 'campaigns.emptyBody' : 'campaigns.emptyClosed')} action={newCampaign('secondary')} />
              )
            }
          />
          <Pager pathname={`/admin/clients/${id}`} query={{}} page={campaigns.page} hasPrevious={campaigns.hasPrevious} hasNext={campaigns.hasNext} anchor="campaigns" />
          {campaigns.rows.length > 0 && active ? <div>{newCampaign('secondary')}</div> : null}
        </Card>
      </section>
      <ClientState client={{ id, status: client.status }} />
    </PanelShell>
  );
}
