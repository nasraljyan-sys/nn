import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import type { Panel, SessionContext } from '@/lib/auth/context';
import { navOf, plannedSection } from '@/lib/panel/nav';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell } from './panel-shell';

/**
 * The page of a section that is in the menu but not built yet. It says which module
 * delivers it and what will appear, so an unfinished section is never mistaken for a
 * broken or an empty one (CLAUDE.md rule 9). A section this person may not open, or one
 * that does not exist, is "not found".
 */
export async function PlannedSection({ panel, section, context }: { panel: Panel; section: string; context: SessionContext }) {
  const item = plannedSection(panel, section);
  if (!item || !navOf(panel, context).some((allowed) => allowed.key === section)) notFound();
  const t = await getTranslations('panel');
  const text = t as unknown as (key: string, values?: Record<string, string>) => string;
  return (
    <PanelShell context={context} panel={panel} current={section}>
      <PageHeader
        eyebrow={t(`${panel}.nav`)}
        title={text(`${panel}.sections.${section}.nav`)}
        chip={<StatusChip tone="mute">{t('planned.chip')}</StatusChip>}
      />
      <EmptyState
        icon={item.icon}
        title={t('planned.title', { module: text(`modules.${item.module}`) })}
        body={
          <>
            <span className="font-semibold text-ink">{t('planned.will')}: </span>
            {text(`${panel}.sections.${section}.what`)}
          </>
        }
        action={
          <Link href={`/${panel}`} className={buttonClass('secondary')}>
            {t('planned.back')}
          </Link>
        }
      />
    </PanelShell>
  );
}
