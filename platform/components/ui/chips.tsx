import { getTranslations } from 'next-intl/server';
import { StatusChip } from './status-chip';

/** Marks invented figures, wherever they are shown (CLAUDE.md rule 10). */
export async function DemoChip() {
  const t = await getTranslations('common');
  return <StatusChip tone="wait">{t('demoData')}</StatusChip>;
}

/** Marks money that did not move: every payment during development (D7, BR-6.17). */
export async function SimulatedChip() {
  const t = await getTranslations('common');
  return <StatusChip tone="wait">{t('simulated')}</StatusChip>;
}
