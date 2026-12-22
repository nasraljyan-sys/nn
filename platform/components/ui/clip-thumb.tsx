import { Icon } from './icon';

/**
 * Stands in for a clip: a neutral 9:16 rectangle (design system §4.2). No image is fetched
 * from a platform to fill it — the link beside it opens the clip where it was published.
 */
export function ClipThumb({ label, size = 'md' }: { label: string; size?: 'sm' | 'md' }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`flex aspect-[9/16] shrink-0 items-center justify-center rounded-chip bg-line-soft text-muted ${size === 'sm' ? 'w-8' : 'w-11'}`}
    >
      <Icon name="clip" className={size === 'sm' ? 'size-4' : 'size-5'} />
    </span>
  );
}
