import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { createClient } from '@/lib/supabase/server';
import { agencyRoles } from '@/lib/validation/auth';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { Card } from '@/components/ui/card';
import { PanelShell, Stage } from '@/components/panel/panel-shell';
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
      <Stage eyebrow={t('agencyEyebrow')} title={t('agencyTitle')}>
        <p className="text-body max-w-[60ch] text-blue-on">{owner ? t('agencyLeadOwner') : t('agencyLead')}</p>
      </Stage>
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
      <Card title={t('rolesTable.title')} lead={t('rolesTable.lead')}>
        <DefinitionList items={agencyRoles.map((role) => ({ label: tr(role), value: t(`rolesTable.${role}`) }))} />
      </Card>
    </PanelShell>
  );
}
