import type { Platform } from '@/lib/campaigns/types';
import { Icon } from './icon';
import { PlatformIcon } from './platform-icon';

const sizes = { sm: 'w-8', md: 'w-11', lg: 'w-16', xl: 'w-24' } as const;

/**
 * Stands for a clip: a plain 9:16 tile with the mark of the platform it is on. No image is fetched
 * to fill it and none is drawn in its place: the link beside it opens the clip where it was published.
 */
export function ClipThumb({ label, size = 'md', platform }: { label: string; size?: keyof typeof sizes; platform?: Platform }) {
  return (
    <span role="img" aria-label={label} className={`flex aspect-[9/16] shrink-0 items-center justify-center rounded-[8px] bg-ink text-surface ${sizes[size]}`}>
      {platform ? <PlatformIcon platform={platform} className={size === 'sm' ? 'size-3' : size === 'md' ? 'size-4' : 'size-6'} /> : <Icon name="play" className={size === 'sm' ? 'size-3.5' : 'size-5'} />}
    </span>
  );
}
