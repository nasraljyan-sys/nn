import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { StatusChip } from '@/components/ui/status-chip';
import { ComingNext } from '@/components/panel/coming-next';
import { PanelShell, Stage } from '@/components/panel/panel-shell';

export default async function BrandHomePage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand');
  const t = await getTranslations('panel');
  const tr = await getTranslations('roles');
  const name = locale === 'en' && brand.name_en ? brand.name_en : brand.name_ar;
  return (
    <PanelShell context={context} panel="brand" current="overview">
      <Stage eyebrow={t('brand.eyebrow', { org: name })} title={t('greeting', { name: context.full_name ?? '' })}>
        <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
          {brand.roles.map((role) => (
            <li key={role}>
              <StatusChip tone="info">{tr(role)}</StatusChip>
            </li>
          ))}
        </ul>
      </Stage>
      <ComingNext panel="brand" />
    </PanelShell>
  );
}
