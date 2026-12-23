import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { client } from '@/lib/campaigns/people-data';
import { panelMetadata } from '@/lib/panel/metadata';
import { brandPermissions } from '@/lib/validation/auth';
import { ClientForm } from '@/components/admin-people/client-form';
import { Card, PanelShell, Stage } from '@/components/panel/panel-shell';
import { TeamSection } from '@/components/team/team-section';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'team' }, ({ t }) => t('team.brandTitle'));

export default async function BrandTeamPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/team');
  const t = await getTranslations('team');
  const owner = brand.roles.includes('brand_owner');
  const delegate = brand.permissions.manage_team === true;
  const details = owner ? await client(brand.org_id) : null;
  const tr = await getTranslations('results.account');
  const name = locale === 'en' && brand.name_en ? brand.name_en : brand.name_ar;
  return (
    <PanelShell context={context} panel="brand" current="team">
      <Stage eyebrow={t('brandEyebrow', { org: name })} title={t('brandTitle')}>
        <p className="text-body max-w-[60ch] text-blue-on">{owner ? t('brandLeadOwner') : t('brandLead')}</p>
      </Stage>
      {details ? (
        <Card title={tr('title')} lead={tr('lead')}>
          <ClientForm
            locale={locale}
            client={{ id: details.id, name_ar: details.name_ar, name_en: details.name_en, commercial_reg: details.commercial_reg, vat_number: details.vat_number, billing_email: details.billing_email }}
          />
        </Card>
      ) : null}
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
