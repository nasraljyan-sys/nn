import { getTranslations } from 'next-intl/server';
import type { Platform } from '@/lib/campaigns/types';
import { StatusChip } from '@/components/ui/status-chip';

/** The platforms a campaign is for, by name. No logos: they belong to their owners. */
export async function PlatformMarks({ platforms }: { platforms: Platform[] }) {
  const t = await getTranslations('platforms');
  if (platforms.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {platforms.map((platform) => (
        <li key={platform}>
          <StatusChip tone="mute">{t(platform)}</StatusChip>
        </li>
      ))}
    </ul>
  );
}
