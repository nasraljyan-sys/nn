import { clipCut } from '@/components/ui/clip-cut';

/**
 * The picture that stands in for a clip where a tile has no fixed shape: the same cut of the
 * logo as its `ClipThumb`. It fills the box it is put in, and is cropped from below as that gets lower.
 */
export function TileArt({ seed }: { seed: string }) {
  const { base, cut, points } = clipCut(seed);
  return (
    <svg viewBox="0 0 36 64" width="100%" height="100%" preserveAspectRatio="xMidYMin slice">
      <rect width="36" height="64" className={base} />
      <polygon points={points} className={cut} />
    </svg>
  );
}
