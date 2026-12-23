import { getTranslations } from 'next-intl/server';
import { formatFileSize } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Icon } from '@/components/ui/icon';
import { typeNameOf } from './type-names';

/**
 * A stored file, offered as a download and never shown inside the application. A plain
 * anchor on purpose: `Link` would fetch the address ahead of time, and every opening is
 * written down. The storage service it leads to is not told which page the person was on.
 */
export async function FileLink({ fileId, title, mime, sizeBytes, locale }: { fileId: string; title: string | null; mime: string; sizeBytes: number; locale: Locale }) {
  const t = await getTranslations('campaignParts');
  return (
    <a
      href={`/api/files/${fileId}?l=${locale}`}
      referrerPolicy="no-referrer"
      className="text-small inline-flex min-h-11 flex-wrap items-center gap-x-2 font-semibold text-blue-700 underline-offset-4 hover:underline"
    >
      <Icon name="download" />
      <span>
        {t('file.download')}
        <span className="sr-only">
          {' '}
          <bdi>{title?.trim() || t('content.untitled')}</bdi>
        </span>
      </span>
      <span className="text-label font-normal text-muted">
        <bdi>{typeNameOf(mime) ?? t('file.unknownType')}</bdi> · {formatFileSize(sizeBytes, locale)}
      </span>
    </a>
  );
}
