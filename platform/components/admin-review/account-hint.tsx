import { getTranslations } from 'next-intl/server';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';

/** What is known about who published the clip, and that none of it replaces looking. */
export async function AccountHint({ named, verifiedAt, locale }: { named: boolean; verifiedAt: string | null; locale: Locale }) {
  const t = await getTranslations('adminReview.clip.account');
  return (
    <div className="text-small flex flex-col gap-1 rounded-control bg-line-soft p-4">
      {verifiedAt !== null ? <p>{t('verified', { date: formatDate(verifiedAt, locale) })}</p> : null}
      <p>{t(named ? 'named' : 'unnamed')}</p>
      <p className="font-semibold">{t('look')}</p>
    </div>
  );
}
