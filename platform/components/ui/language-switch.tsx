'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/i18n/navigation';

/**
 * Switches language while staying on the same page. The link's name is the language's own
 * name, marked with its `lang`, so it reads correctly to everyone and matches what is shown.
 */
export function LanguageSwitch() {
  const t = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const target = locale === 'ar' ? 'en' : 'ar';
  return (
    <Link
      href={pathname}
      locale={target}
      lang={target}
      className="text-small inline-flex min-h-11 items-center rounded-control border border-line bg-surface px-4 font-semibold text-ink transition-colors duration-100 hover:border-blue-300"
    >
      {t('switchLanguage')}
    </Link>
  );
}
