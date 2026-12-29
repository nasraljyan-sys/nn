import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { LEGAL_UPDATED_AT } from '@/lib/site';
import { Alert } from '@/components/ui/alert';
import { TextLink } from '@/components/ui/tile';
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
        <PageIntro badge={t('badge')} title={t(`${doc}.title`)} lead={t('updated', { date: formatDate(LEGAL_UPDATED_AT, locale) })} />
        <div className="max-w-[75ch]">
          <Alert tone="wait">{t('draft')}</Alert>
        </div>
      </div>
      <div className="grid gap-9 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-16">
        <nav aria-label={t('contents')} className="lg:sticky lg:top-[calc(var(--bar)+112px)]">
          <ol className="divide-y divide-line border-y border-line">
            {sections.map((key, index) => (
              <li key={key}>
                <a href={`#${key}`} className="flex min-h-11 items-center gap-3 py-2 text-[15px] font-semibold text-muted transition-colors hover:text-blue-700">
                  <span className="fig w-5 text-blue-700">{index + 1}</span>
                  {t(`${doc}.${key}.t`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex max-w-[72ch] flex-col gap-10">
          {sections.map((key, index) => (
            <section key={key} id={key} className="flex scroll-mt-28 flex-col gap-3">
              <h2 className="h-item">
                <span className="fig me-1 text-blue-700">{index + 1}</span> {t(`${doc}.${key}.t`)}
              </h2>
              <p className="text-[16px] leading-[1.9] text-pretty text-muted">{t(`${doc}.${key}.b`)}</p>
            </section>
          ))}
          <p className="flex flex-wrap items-center gap-x-2 border-t border-line pt-6 text-[16px]">
            {t('stageLead')}
            <TextLink href="/contact" className="inline-flex min-h-11 items-center">
              {tf('contact')}
            </TextLink>
          </p>
        </div>
      </div>
    </PageBody>
  );
}
