import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { Reading } from '@/lib/rewards/narrow';
import { FileLink } from '@/components/campaigns/file-link';
import { SourcedNumber } from '@/components/ui/sourced-number';

/**
 * A view count as it was read: the number never stands without where it came from, when it
 * was read, who entered it, and its proof (D8, BR-4.2).
 */
export async function ReadingFigure({ reading, locale, size }: { reading: Pick<Reading, 'views' | 'source' | 'captured_at' | 'recorded_by_name' | 'recorded_by_me' | 'proof'>; locale: Locale; size?: 'md' | 'lg' }) {
  const t = await getTranslations('rewards');
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <SourcedNumber
        value={formatCount(reading.views)}
        unit={t('views.unit')}
        source={reading.source === 'api' ? 'platform' : 'manual'}
        sourceLabel={t(`source.${reading.source}`)}
        readAt={t('views.readAt', { when: formatDateTime(reading.captured_at, locale) })}
        size={size}
      />
      {reading.recorded_by_me ? (
        <p className="text-label text-muted">{t('views.byMe')}</p>
      ) : reading.recorded_by_name !== null ? (
        <p className="text-label text-muted">{t.rich('views.by', { name: () => <bdi>{reading.recorded_by_name}</bdi> })}</p>
      ) : null}
      {reading.proof ? <FileLink fileId={reading.proof.file_id} title={t('views.proof')} mime={reading.proof.mime} sizeBytes={reading.proof.size_bytes} locale={locale} /> : null}
    </div>
  );
}
