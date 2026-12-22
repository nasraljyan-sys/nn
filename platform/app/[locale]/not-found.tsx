import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  return (
    <main id="main" className="mx-auto flex min-h-[70dvh] max-w-[60ch] flex-col items-start justify-center gap-4 px-6">
      <h1 className="font-display text-[clamp(30px,4vw,44px)] leading-[1.2] font-extrabold">{t('title')}</h1>
      <p className="text-body text-muted">{t('lead')}</p>
      <Link
        href="/"
        className="text-small inline-flex min-h-11 items-center rounded-control bg-blue-600 px-5 font-semibold text-surface transition-colors duration-100 hover:bg-blue-700"
      >
        {t('home')}
      </Link>
    </main>
  );
}
