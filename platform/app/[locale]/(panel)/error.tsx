'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import { Button, buttonClass } from '@/components/ui/button';

/**
 * What a dashboard page shows when it failed on the server — a loader that could not read,
 * for instance. It says so in plain words and offers to try again. Nothing of the error
 * itself is shown: its text is written for the server's log, not for the person.
 *
 * It stands in place of the whole page, the dashboard's menu included, so it also carries a
 * way out for when trying again does not help: the same link the "not found" page has.
 */
export default function PanelError({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('panel.error');
  const tErrors = useTranslations('errors');
  const tNotFound = useTranslations('notFound');
  return (
    <main id="main" className="mx-auto flex min-h-[70dvh] max-w-[60ch] flex-col items-start justify-center gap-4 px-6">
      <h1 className="font-display text-[clamp(30px,4vw,44px)] leading-[1.2] font-extrabold">{t('title')}</h1>
      <p className="text-body text-muted">{tErrors('INTERNAL')}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => retry()}>{t('retry')}</Button>
        <Link href="/" className={buttonClass('secondary')}>
          {tNotFound('home')}
        </Link>
      </div>
    </main>
  );
}
