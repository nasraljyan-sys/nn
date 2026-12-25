import { getTranslations } from 'next-intl/server';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Icon } from '@/components/ui/icon';

/** What is known about who published the clip, and that none of it replaces looking. */
export async function AccountHint({ named, verifiedAt, locale }: { named: boolean; verifiedAt: string | null; locale: Locale }) {
  const t = await getTranslations('adminReview.clip.account');
  return (
    <>
      <ul className="text-small flex flex-col gap-1.5">
        {verifiedAt !== null ? (
          <li className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 size-4 shrink-0 text-ok-fg" />
            {t('verified', { date: formatDate(verifiedAt, locale) })}
          </li>
        ) : null}
        <li className="flex items-start gap-2">
          <Icon name={named ? 'check' : 'alert'} className={`mt-0.5 size-4 shrink-0 ${named ? 'text-ok-fg' : 'text-wait-fg'}`} />
          {t(named ? 'named' : 'unnamed')}
        </li>
      </ul>
      <p className="text-small text-muted">{t('look')}</p>
    </>
  );
}
