import type { Platform } from '@/lib/campaigns/types';
import { clipCut } from './clip-cut';
import { Icon } from './icon';
import { PlatformIcon } from './platform-icon';

const sizes = { sm: 'w-8', md: 'w-11', lg: 'w-16', xl: 'w-24' } as const;

/**
 * Stands in for a clip: a 9:16 tile in the brand's own colours (design system §4.2). No image
 * is fetched from a platform to fill it — the link beside it opens the clip where it was
 * published. `seed` is what tells one clip's tile from the next, such as its address.
 */
export function ClipThumb({ label, size = 'md', platform, seed = '' }: { label: string; size?: keyof typeof sizes; platform?: Platform; seed?: string }) {
  const { base, cut, points } = clipCut(seed);
  return (
    <span role="img" aria-label={label} className={`relative flex aspect-[9/16] shrink-0 items-center justify-center overflow-hidden rounded-[8px] text-surface ${sizes[size]}`}>
      <svg aria-hidden="true" viewBox="0 0 36 64" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <rect width="36" height="64" className={base} />
        <polygon points={points} className={cut} />
      </svg>
      {platform ? <PlatformIcon platform={platform} className={`relative ${size === 'sm' ? 'size-3' : size === 'md' ? 'size-4' : 'size-6'}`} /> : <Icon name="play" className={`relative ${size === 'sm' ? 'size-3.5' : 'size-5'}`} />}
    </span>
  );
}
