import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';

/** A quiet outlined mark beside a figure or a title. It takes the colour around it. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-chip px-1.5 pb-px font-sans text-micro leading-[1.5] font-semibold whitespace-nowrap ring-1 ring-current/30 ring-inset">{children}</span>;
}

/** Marks invented figures, wherever they are shown (CLAUDE.md rule 10). */
export async function DemoChip() {
  const t = await getTranslations('common');
  return <Tag>{t('demoData')}</Tag>;
}

/** Marks money that did not move: every payment during development (D7, BR-6.17). */
export async function SimulatedChip() {
  const t = await getTranslations('common');
  return <Tag>{t('simulated')}</Tag>;
}
