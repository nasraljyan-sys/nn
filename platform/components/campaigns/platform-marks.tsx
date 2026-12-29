import { getTranslations } from 'next-intl/server';
import type { Platform } from '@/lib/campaigns/types';
import { PlatformIcon } from '@/components/ui/platform-icon';

/** The platforms a campaign is for: the glyph and the name. */
export async function PlatformMarks({ platforms, names = true }: { platforms: Platform[]; /** Off where the row is short: the names are then only read out. */ names?: boolean }) {
  const t = await getTranslations('platforms');
  if (platforms.length === 0) return null;
  return (
    <ul className="text-label flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
      {platforms.map((platform) => (
        <li key={platform} className="inline-flex items-center gap-1.5">
          <PlatformIcon platform={platform} />
          <span className={names ? '' : 'sr-only'}>{t(platform)}</span>
        </li>
      ))}
    </ul>
  );
}
