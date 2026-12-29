'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/i18n/navigation';
import { Icon } from './icon';

/**
 * Switches language while staying on the same page. The link's name is the language's own
 * name, marked with its `lang`, so it reads correctly to everyone and matches what is shown.
 */
export function LanguageSwitch({ className = 'bg-surface text-ink ring-1 ring-line ring-inset hover:bg-line-soft' }: { /** Its colours, where it stands on something other than the page. */ className?: string }) {
  const t = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const target = locale === 'ar' ? 'en' : 'ar';
  return (
    <Link
      href={pathname}
      locale={target}
      lang={target}
      className={`text-small inline-flex min-h-11 items-center gap-2 rounded-control px-3.5 font-semibold transition-colors duration-150 ${className}`}
    >
      <Icon name="globe" className="size-[18px]" />
      {t('switchLanguage')}
    </Link>
  );
}
