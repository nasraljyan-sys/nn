import type { Platform } from '@/lib/campaigns/types';
import { Icon } from './icon';
import { PlatformIcon } from './platform-icon';

const sizes = { sm: 'w-8', md: 'w-11', lg: 'w-16', xl: 'w-24' } as const;
/** The cut of the logo at four places, in the brand's own colours. Which one a clip gets follows from its address, so it is always the same. */
const cuts = [
  { base: 'fill-ink', cut: 'fill-blue-600', points: '14,64 25,0 36,0 36,64' },
  { base: 'fill-blue-600', cut: 'fill-blue-700', points: '0,0 24,0 13,64 0,64' },
  { base: 'fill-blue-700', cut: 'fill-ink', points: '20,64 31,0 36,0 36,64' },
  { base: 'fill-ink', cut: 'fill-blue-700', points: '0,0 17,0 6,64 0,64' },
] as const;
const cutOf = (seed: string) => {
  let sum = 0;
  for (const letter of seed) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return cuts[sum % cuts.length] ?? cuts[0];
};

/**
 * Stands in for a clip: a 9:16 tile in the brand's own colours (design system §4.2). No image
 * is fetched from a platform to fill it — the link beside it opens the clip where it was
 * published. `seed` is what tells one clip's tile from the next, such as its address.
 */
export function ClipThumb({ label, size = 'md', platform, seed = '' }: { label: string; size?: keyof typeof sizes; platform?: Platform; seed?: string }) {
  const { base, cut, points } = cutOf(seed);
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
