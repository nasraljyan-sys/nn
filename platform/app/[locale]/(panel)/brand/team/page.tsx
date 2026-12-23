import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { brandPermissions } from '@/lib/validation/auth';
import { PanelShell, Stage } from '@/components/panel/panel-shell';
import { TeamSection } from '@/components/team/team-section';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'team' }, ({ t }) => t('team.brandTitle'));

export default async function BrandTeamPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/team');
  const t = await getTranslations('team');
  const owner = brand.roles.includes('brand_owner');
  const delegate = brand.permissions.manage_team === true;
  const name = locale === 'en' && brand.name_en ? brand.name_en : brand.name_ar;
  return (
    <PanelShell context={context} panel="brand" current="team">
      <Stage eyebrow={t('brandEyebrow', { org: name })} title={t('brandTitle')}>
        <p className="text-body max-w-[60ch] text-blue-on">{owner ? t('brandLeadOwner') : t('brandLead')}</p>
      </Stage>
      <TeamSection
        orgId={brand.org_id}
        kind="brand"
        selfId={context.user_id}
        canEdit={owner}
        canInvite={owner || delegate}
        inviteRoles={owner ? ['brand_member', 'brand_owner'] : ['brand_member']}
        invitePermissions={owner ? brandPermissions : brandPermissions.filter((permission) => brand.permissions[permission] === true)}
      />
    </PanelShell>
  );
}
