import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export default async function BrandHomePage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand');
  const t = await getTranslations('panel');
  const tr = await getTranslations('roles');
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
        <p className="text-body max-w-[60ch] text-blue-on">{t('brand.home.stageLead')}</p>
      </Stage>
      <EmptyState
        icon="megaphone"
        title={t('brand.home.emptyTitle')}
        body={t('brand.home.emptyBody')}
        action={
          <Link href="/join/advertiser" className={buttonClass('primary')}>
            {t('brand.home.emptyAction')}
          </Link>
        }
      />
    </PanelShell>
  );
}
