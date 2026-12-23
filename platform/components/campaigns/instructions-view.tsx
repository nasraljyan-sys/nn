import { getTranslations } from 'next-intl/server';
import type { ClipperTerms, TermsVersion } from '@/lib/campaigns/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { StatusChip } from '@/components/ui/status-chip';
import { Fold } from './fold';
import { FreeText, LongText } from './long-text';

type Version = TermsVersion | ClipperTerms;

/** One version, whole: when it was published, what changed, its text and what it asks of a clip. */
export async function VersionBody({ version, locale }: { version: Version; locale: Locale }) {
  const t = await getTranslations('campaignParts.instructions');
  const { hashtags, disclosure } = version.requirements;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-label text-muted">{t('published', { date: formatDateTime(version.published_at, locale) })}</p>
      {version.change_note?.trim() ? (
        <div className="flex flex-col gap-1 rounded-control bg-line-soft px-4 py-3">
          <p className="text-label font-semibold text-muted">{t('changeNote')}</p>
          <FreeText text={version.change_note} />
        </div>
      ) : null}
      <LongText ar={version.body_ar} en={version.body_en} locale={locale} />
      {hashtags.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-label font-semibold text-muted">{t('hashtags')}</p>
          <ul className="text-body flex flex-wrap gap-x-4 gap-y-1 font-semibold">
            {hashtags.map((tag) => (
              // Its own direction, not the page's: an Arabic tag has its # on the right.
              <li key={tag} className="min-w-0 [overflow-wrap:anywhere]">
                <bdi>#{tag}</bdi>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {disclosure ? (
        <div className="flex flex-col gap-1">
          <p className="text-label font-semibold text-muted">{t('disclosure')}</p>
          <p className="text-body">{t('disclosureText')}</p>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The instructions clippers accept: the version in force, then the earlier ones, closed.
 * `accepted` is the version the reader accepted, on a clipper's page. Nothing is shown while
 * no version was published: the page says so in its own words.
 */
export async function InstructionsView({ versions, current, accepted, locale }: { versions: Version[]; current: number | null; accepted?: number | null; locale: Locale }) {
  const newestFirst = [...versions].sort((a, b) => b.version - a.version);
  const shown = newestFirst.find((version) => version.version === current) ?? newestFirst[0];
  if (!shown) return null;
  const t = await getTranslations('campaignParts.instructions');
  const older = newestFirst.filter((version) => version !== shown);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-body font-bold">{t('version', { version: shown.version })}</h3>
          <StatusChip tone="ok">{t('current')}</StatusChip>
        </div>
        {accepted ? (
          <p className="text-small font-semibold text-muted">{t(accepted < shown.version ? 'acceptedOlder' : 'accepted', { version: accepted })}</p>
        ) : null}
        <VersionBody version={shown} locale={locale} />
      </div>
      {older.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-small font-bold">{t('older')}</h3>
          {older.map((version) => (
            <Fold key={version.version} summary={t('version', { version: version.version })}>
              <VersionBody version={version} locale={locale} />
            </Fold>
          ))}
        </div>
      ) : null}
    </div>
  );
}
