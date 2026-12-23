import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCan } from '@/lib/auth/permissions';
import { countCampaigns } from '@/lib/campaigns/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: '' }, ({ t }) => t('panel.brand.home.title'));

export default async function BrandHomePage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand');
  const campaigns = await countCampaigns({ orgId: brand.org_id });
  const t = await getTranslations('panel');
  const tb = await getTranslations('brandCampaigns.home');
  const tr = await getTranslations('roles');
  const canRequest = brandCan(brand, 'request_campaign');
  const name = locale === 'en' && brand.name_en ? brand.name_en : brand.name_ar;
  return (
    <PanelShell context={context} panel="brand" current="">
      <PageHeader eyebrow={name} title={t('brand.home.title')} />
      <Stage titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
        <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
          {brand.roles.map((role) => (
            <li key={role}>
              <StatusChip tone="info">{tr(role)}</StatusChip>
            </li>
          ))}
        </ul>
        <p className="text-body max-w-[60ch] text-blue-on">{campaigns > 0 ? tb('stageLead', { count: campaigns }) : t('brand.home.stageLead')}</p>
      </Stage>
      <EmptyState
        icon="megaphone"
        title={campaigns > 0 ? tb('again') : t('brand.home.emptyTitle')}
        body={
          <>
            <p>{t('brand.home.emptyBody')}</p>
            {canRequest ? null : <p className="mt-2 font-semibold">{t('brand.home.noPermission')}</p>}
          </>
        }
        action={
          <div className="flex flex-wrap gap-2">
            {canRequest ? (
              <Link href="/brand/campaigns/new" className={buttonClass('primary')}>
                {t('brand.home.emptyAction')}
              </Link>
            ) : null}
            <Link href="/brand/campaigns" className={buttonClass('secondary')}>
              {t('brand.home.openCampaigns')}
            </Link>
          </div>
        }
      />
    </PanelShell>
  );
}
