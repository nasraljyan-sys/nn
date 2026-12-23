import { getTranslations } from 'next-intl/server';
import type { Platform } from '@/lib/campaigns/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { viewColumns } from '@/lib/results/columns';
import type { Figure } from '@/lib/results/narrow';
import { ClipColumns } from '@/components/ui/clip-columns';

/** The clips' columns, drawn from approved readings only. A clip without one has no column. */
export async function ViewsChart({
  title,
  clips,
  tone,
  locale,
}: {
  title: string;
  clips: { platform: Platform; figure: Figure | null; name: string }[];
  tone?: 'on-stage' | 'on-surface';
  locale: Locale;
}) {
  const t = await getTranslations('results.chart');
  const tp = await getTranslations('platforms');
  const tr = await getTranslations('rewards');
  const read = clips.flatMap(({ figure, platform, name }) =>
    figure === null ? [] : [{ views: figure.views, label: `${name} · ${tp(platform)} · ${tr(`source.${figure.source}`)} · ${tr('views.readAt', { when: formatDateTime(figure.captured_at, locale) })}` }],
  );
  if (read.length === 0) return null;
  const { columns, thousands } = viewColumns(read, { highlight: tone !== 'on-stage' });
  return <ClipColumns title={title} unit={t(thousands ? 'unit' : 'unitOnes')} columns={columns} tone={tone} tableHeaders={{ item: t('clip'), value: t('views') }} />;
}
