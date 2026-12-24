import { getTranslations } from 'next-intl/server';
import { isProduction, publicEnv } from '@/lib/env';

/**
 * Permanent banner on every screen outside production, so demo data can never be
 * mistaken for real data (CLAUDE.md rule 10, design system §4.2). Its height is `--bar`, set on
 * the body: what sticks to the top of the window sticks below it.
 */
export async function EnvBanner() {
  if (isProduction) return null;
  const t = await getTranslations('envBanner');
  const env = publicEnv.NEXT_PUBLIC_APP_ENV === 'staging' ? 'staging' : 'development';
  return (
    <div role="note" className="text-micro sticky top-0 z-50 flex h-(--bar) items-center justify-center overflow-hidden bg-wait-bg px-4 text-center font-semibold whitespace-nowrap text-wait-fg print:static">
      {t(env)}
    </div>
  );
}
