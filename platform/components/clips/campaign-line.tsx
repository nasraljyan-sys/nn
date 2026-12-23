import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { LocalText } from '@/components/campaigns/long-text';

/** Says that a list holds one campaign's clips only, with the way back to all of them. */
export async function CampaignLine({ name, allHref, locale }: { name: { ar: string; en: string | null }; allHref: string; locale: Locale }) {
  const t = await getTranslations('clipParts.campaignLine');
  return (
    <p className="text-small flex flex-wrap items-center gap-x-3">
      <span className="min-w-0 [overflow-wrap:anywhere]">{t.rich('only', { campaign: () => <strong><LocalText ar={name.ar} en={name.en} locale={locale} /></strong> })}</span>
      <Link href={allHref} className="inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline">
        {t('all')}
      </Link>
    </p>
  );
}
