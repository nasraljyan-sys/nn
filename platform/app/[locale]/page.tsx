import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Link } from '@/lib/i18n/navigation';
import { routing } from '@/lib/i18n/routing';
import { buttonClass } from '@/components/ui/button';
import { formatAmount, formatCount } from '@/lib/money';
import { Logo } from '@/components/ui/logo';
import { StatusChip } from '@/components/ui/status-chip';
import { LanguageSwitch } from '@/components/ui/language-switch';

/**
 * Foundation check page (Module 1). It is not the marketing home page — that is Module 3.
 * Its only job is to prove, in a real browser, that fonts, direction, numerals and the
 * design tokens work in both languages. The figures on it are illustrative and labelled so.
 */
export default async function FoundationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();

  const checks = ['checkFonts', 'checkDirection', 'checkNumbers', 'checkTokens'] as const;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8 px-[clamp(16px,4vw,48px)] py-8">
      <header className="flex items-center justify-between gap-4">
        <Logo label={t('common.brand')} />
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/login" className={buttonClass('secondary')}>
            {t('foundation.signIn')}
          </Link>
          <Link href="/signup" className={buttonClass('primary')}>
            {t('foundation.signUp')}
          </Link>
          <LanguageSwitch />
        </div>
      </header>

      <main id="main" className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <StatusChip tone="info">{t('foundation.eyebrow')}</StatusChip>
          </div>
          <h1 className="font-display text-[clamp(30px,4vw,44px)] leading-[1.2] font-extrabold">
            {t('foundation.title')}
          </h1>
          <p className="text-body max-w-[60ch] text-muted">{t('foundation.lead')}</p>
        </div>

        {/* One blue stage per screen, carrying the screen's key number (design system §1). */}
        <section
          aria-labelledby="stage-label"
          className="flex flex-wrap items-end justify-between gap-6 rounded-stage bg-blue-600 p-[clamp(20px,4vw,40px)] text-surface"
        >
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="stage-label" className="text-small font-semibold text-blue-on">
                {t('foundation.stageLabel')}
              </h2>
              <StatusChip tone="wait">{t('common.demoData')}</StatusChip>
            </div>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="num text-[clamp(40px,7vw,64px)] leading-none font-black">{formatCount(1284000)}</span>
              <span className="text-body text-blue-on">{t('foundation.stageUnit')}</span>
            </p>
            <p className="text-label text-blue-on">{t('foundation.stageSource')}</p>
          </div>

          <div className="flex flex-col gap-1 rounded-card bg-surface p-5 text-ink">
            <span className="text-label font-semibold text-muted">{t('foundation.sampleAmountLabel')}</span>
            <span className="flex items-baseline gap-2 whitespace-nowrap">
              <span className="num text-[28px] leading-[1.1] font-extrabold">{formatAmount(124050)}</span>
              <span className="text-small text-muted">{t('common.currency')}</span>
            </span>
            <div>
              <StatusChip tone="wait">{t('common.simulated')}</StatusChip>
            </div>
          </div>
        </section>

        <section aria-labelledby="checks-title" className="rounded-card bg-surface p-6 shadow-card">
          <h2 id="checks-title" className="font-display text-2xl leading-[1.3] font-extrabold">
            {t('foundation.checksTitle')}
          </h2>
          <ul className="text-body mt-4 flex flex-col gap-3 text-muted">
            {checks.map((key) => (
              <li key={key} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.7em] size-2 shrink-0 rounded-full bg-blue-600" />
                <span>{t(`foundation.${key}`)}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
