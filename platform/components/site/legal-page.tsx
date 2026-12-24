import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { LEGAL_UPDATED_AT } from '@/lib/site';
import { Link } from '@/lib/i18n/navigation';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { Stage } from '@/components/ui/stage';
import { PageBody, PageIntro } from './site-shell';

const sections = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'] as const;

/**
 * The terms and the privacy policy. Both are drafts written to match how the system
 * actually behaves; they carry a notice saying so until a lawyer has reviewed them.
 */
export async function LegalPage({ doc }: { doc: 'terms' | 'privacy' }) {
  const t = await getTranslations('site.legal');
  const tf = await getTranslations('site.footer');
  const locale = (await getLocale()) as Locale;
  return (
    <PageBody>
      <div className="flex flex-col gap-5">
        <PageIntro title={t(`${doc}.title`)} lead={t('updated', { date: formatDate(LEGAL_UPDATED_AT, locale) })} />
        <div className="max-w-[75ch]">
          <Alert tone="wait">{t('draft')}</Alert>
        </div>
      </div>
      <div className="grid gap-8 desk:grid-cols-[240px_minmax(0,1fr)] desk:items-start">
        <nav aria-label={t('contents')} className="rounded-card bg-surface p-4 shadow-card desk:sticky desk:top-28">
          <ol className="flex flex-col">
            {sections.map((key, index) => (
              <li key={key}>
                <a
                  href={`#${key}`}
                  className="text-small flex min-h-11 items-center gap-3 rounded-control px-2 font-semibold text-muted hover:text-ink"
                >
                  <span className="num text-blue-700">{index + 1}</span>
                  {t(`${doc}.${key}.t`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex max-w-[75ch] flex-col gap-8">
          {sections.map((key, index) => (
            <section key={key} id={key} className="flex scroll-mt-24 flex-col gap-2">
              <h2 className="t-h3">
                <span className="num text-blue-700">{index + 1}.</span> {t(`${doc}.${key}.t`)}
              </h2>
              <p className="text-body text-muted">{t(`${doc}.${key}.b`)}</p>
            </section>
          ))}
        </div>
      </div>
      <Stage compact>
        <p className="text-body max-w-[60ch]">{t('stageLead')}</p>
        <div>
          <Link href="/contact" className={buttonClass('on-stage')}>
            {tf('contact')}
          </Link>
        </div>
      </Stage>
    </PageBody>
  );
}
