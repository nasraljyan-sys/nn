import { getLocale, getTranslations } from 'next-intl/server';
import type { messages } from '@/lib/i18n/messages';
import { StatusChip } from '@/components/ui/status-chip';

export type LaterItem = keyof (typeof messages)['ar']['campaignParts']['later']['items'];

/** What this page will hold once later modules are built, so that nobody looks for it now. */
export async function LaterNote({ items }: { items: LaterItem[] }) {
  if (items.length === 0) return null;
  const t = await getTranslations('campaignParts.later');
  const tp = await getTranslations('panel.planned');
  const names = new Intl.ListFormat(await getLocale(), { style: 'long', type: 'conjunction' }).format(items.map((item) => t(`items.${item}`)));
  return (
    <p className="text-small text-muted">
      <span className="me-2 inline-flex align-middle">
        <StatusChip tone="mute">{tp('chip')}</StatusChip>
      </span>{' '}
      {t('text', { items: names })}
    </p>
  );
}
