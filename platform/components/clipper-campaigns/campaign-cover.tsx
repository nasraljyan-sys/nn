import type { ReactNode } from 'react';
import { getImageProps } from 'next/image';
import { coverPath } from '@/lib/campaigns/cover';

/** How dark a picture is made for the white words on it: enough for any picture, a white one too. */
const shades = {
  /** They stand at its top, and below them it is seen. */
  top: 'bg-linear-to-b from-ink/80 via-ink/50 to-ink/25',
  /** They stand all over it. */
  all: 'bg-ink/72',
  /** Only signs stand on it. */
  signs: 'bg-ink/50',
} as const;
type Words = keyof typeof shades;

/**
 * The ground a campaign's own facts stand on: its cover, or our colour where the agency has chosen
 * no picture. None is made up for it.
 */
export function CampaignCover({ file = null, sizes = '400px', words = 'top', quiet = false, className = '', children }: { /** The picture that is its cover. */ file?: string | null; sizes?: string; /** Where the words stand on the picture. */ words?: Words; /** Without colour: the campaign is over. */ quiet?: boolean; className?: string; children?: ReactNode }) {
  return (
    <div className={`text-surface ${quiet || file ? 'bg-ink' : 'bg-blue-600'} ${file ? 'relative isolate overflow-hidden' : ''} ${className}`}>
      {file ? <CoverPicture file={file} sizes={sizes} words={quiet ? 'all' : words} quiet={quiet} /> : null}
      {children}
    </div>
  );
}

/** The picture itself, behind what its parent holds. The parent is `relative isolate overflow-hidden`. */
export function CoverPicture({ file, sizes, words, quiet = false }: { file: string; sizes: string; words: Words; quiet?: boolean }) {
  const size = { width: 1280, height: 720 };
  const { src, srcSet } = getImageProps({ src: coverPath(file), alt: '', ...size, sizes }).props;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image's own address and sizes, without the inline style that the pages do not allow */}
      <img src={src} srcSet={srcSet} sizes={sizes} alt="" {...size} loading="lazy" decoding="async" className={`absolute inset-0 -z-10 size-full object-cover ${quiet ? 'grayscale' : ''}`} />
      <span aria-hidden="true" className={`absolute inset-0 -z-10 ${shades[words]}`} />
    </>
  );
}
