'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import { Button, buttonClass } from './button';

/**
 * What stands in place of a page that failed on the server — a loader that could not read, for
 * instance. It says so in plain words and offers to try again. Nothing of the error itself is
 * shown: its text is written for the server's log, not for the person.
 *
 * It also carries a way out for when trying again does not help: the same link the "not found" page
 * has. In a dashboard it replaces the menu too; on the public site it is `framed`, standing between
 * the header and the footer, inside the frame's own main region.
 */
export function PageError({ retry, framed = false }: { error: unknown; retry: () => void; framed?: boolean }) {
  const t = useTranslations('panel.error');
  const tErrors = useTranslations('errors');
  const tNotFound = useTranslations('notFound');
  const Region = framed ? 'div' : 'main';
  return (
    <Region id={framed ? undefined : 'main'} className="mx-auto flex min-h-[70dvh] max-w-[60ch] flex-col items-start justify-center gap-4 px-6">
      <h1 className="font-display text-[clamp(30px,4vw,44px)] leading-[1.2] font-extrabold">{t('title')}</h1>
      <p className="text-body text-muted">{tErrors('INTERNAL')}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => retry()}>{t('retry')}</Button>
        <Link href="/" className={buttonClass('secondary')}>
          {tNotFound('home')}
        </Link>
      </div>
    </Region>
  );
}
