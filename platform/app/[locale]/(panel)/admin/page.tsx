import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { StatusChip } from '@/components/ui/status-chip';
import { ComingNext } from '@/components/panel/coming-next';
import { PanelShell, Stage } from '@/components/panel/panel-shell';

export default async function AdminHomePage(props: PageProps) {
  await pageStart(props);
  const context = await requireAgency('/admin');
  const t = await getTranslations('panel');
  const tr = await getTranslations('roles');
  return (
    <PanelShell context={context} panel="admin" current="overview">
      <Stage eyebrow={t('admin.eyebrow')} title={t('greeting', { name: context.full_name ?? '' })}>
        <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
          {context.agency_roles.map((role) => (
            <li key={role}>
              <StatusChip tone="info">{tr(role)}</StatusChip>
            </li>
          ))}
        </ul>
      </Stage>
      <ComingNext panel="admin" />
    </PanelShell>
  );
}
