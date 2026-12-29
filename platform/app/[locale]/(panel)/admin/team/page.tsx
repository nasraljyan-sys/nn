import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { createClient } from '@/lib/supabase/server';
import { agencyRoles } from '@/lib/validation/auth';
import { Card } from '@/components/ui/card';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { TeamSection } from '@/components/team/team-section';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'team' }, ({ t }) => t('team.agencyTitle'));

export default async function AdminTeamPage(props: PageProps) {
  await pageStart(props);
  const context = await requireAgency('/admin/team');
  const t = await getTranslations('team');
  const tr = await getTranslations('roles');
  const supabase = await createClient();
  const { data: agency } = await supabase.from('organizations').select('id').eq('type', 'agency').single();
  const owner = context.agency_roles.includes('agency_owner');
  return (
    <PanelShell context={context} panel="admin" current="team">
      <PageHeader title={t('agencyTitle')} lead={owner ? t('agencyLeadOwner') : t('agencyLead')} />
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_340px] desk:items-start">
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          {agency ? (
            <TeamSection
              orgId={agency.id}
              kind="agency"
              selfId={context.user_id}
              canEdit={owner}
              canInvite={owner}
              inviteRoles={agencyRoles}
              invitePermissions={[]}
              reauthPath={owner ? '/admin/team' : undefined}
            />
          ) : null}
        </div>
        <Card title={t('rolesTable.title')} lead={t('rolesTable.lead')}>
          <dl className="flex min-w-0 flex-col divide-y divide-line-soft border-t border-line-soft">
            {agencyRoles.map((role) => (
              <div key={role} className="flex min-w-0 flex-col gap-0.5 py-3 last:pb-0">
                <dt className="text-small font-semibold">{tr(role)}</dt>
                <dd className="text-label text-muted">{t(`rolesTable.${role}`)}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </PanelShell>
  );
}
