import { getTranslations } from 'next-intl/server';
import { isProduction, publicEnv } from '@/lib/env';

/**
 * Permanent banner on every screen outside production, so demo data can never be
 * mistaken for real data (CLAUDE.md rule 10, design system §4.2).
 */
export async function EnvBanner() {
  if (isProduction) return null;
  const t = await getTranslations('envBanner');
  const env = publicEnv.NEXT_PUBLIC_APP_ENV === 'staging' ? 'staging' : 'development';
  return (
    <div role="note" className="text-label bg-wait-bg px-4 py-1.5 text-center font-semibold text-wait-fg">
      {t(env)}
    </div>
  );
}
