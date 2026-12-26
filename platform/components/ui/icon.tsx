import type { ReactNode } from 'react';

/**
 * The interface's line icons (design system §9): one 24px grid, 1.75px stroke, round ends.
 * The shapes are drawn for this project, so no icon package is installed. An icon is always
 * decoration here — the text next to it carries the meaning — so it is hidden from
 * screen readers.
 */
const shapes = {
  home: (
    <>
      <path d="m4 11 8-7 8 7" />
      <path d="M6 10v9h12v-9" />
      <path d="M10 19v-5h4v5" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  megaphone: (
    <>
      <path d="M4 10v4h3l7 4V6l-7 4H4Z" />
      <path d="M17.5 9.5a3.5 3.5 0 0 1 0 5" />
      <path d="M7 14v4h2.5" />
    </>
  ),
  clip: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M10 9.2v5.6l4.6-2.8L10 9.2Z" />
    </>
  ),
  columns: (
    <>
      <path d="M5 20V11" />
      <path d="M10 20V4" />
      <path d="M15 20v-7" />
      <path d="M20 20V8" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6" />
      <path d="M9 12h6" />
    </>
  ),
  message: <path d="M4 5h16v11H9l-5 4V5Z" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.6" />
      <path d="M17.5 14.8c2.1.6 3.5 2.4 3.5 5.2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h10" />
      <path d="M18 7h2" />
      <circle cx="16" cy="7" r="2" />
      <path d="M4 17h2" />
      <path d="M10 17h10" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="3" />
      <path d="M3 10h18" />
      <path d="M16 14.5h2" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M5 20h14" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />
    </>
  ),
  book: (
    <>
      <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
      <path d="M5 17a3 3 0 0 1 3-3h11" />
    </>
  ),
  support: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="m6.3 6.3 3.6 3.6" />
      <path d="m14.1 14.1 3.6 3.6" />
      <path d="m17.7 6.3-3.6 3.6" />
      <path d="m9.9 14.1-3.6 3.6" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z" />
      <path d="M10 21h4" />
    </>
  ),
  flag: (
    <>
      <path d="M5 4v17" />
      <path d="M5 5h12l-2.5 4 2.5 4H5" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16" />
      <path d="M7 20h10" />
      <path d="M5 8h14" />
      <path d="m5 8-2.5 6a2.7 2.7 0 0 0 5 0L5 8Z" />
      <path d="m19 8-2.5 6a2.7 2.7 0 0 0 5 0L19 8Z" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M3 7h18v3H3z" />
      <path d="M12 7v13" />
      <path d="M12 7c-1-3.2-5-3.2-5-.6S10 7 12 7Zm0 0c1-3.2 5-3.2 5-.6S14 7 12 7Z" />
    </>
  ),
  table: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 9h16" />
      <path d="M10 9v11" />
    </>
  ),
  file: (
    <>
      <path d="M7 3h7l5 5v13H7V3Z" />
      <path d="M14 3v5h5" />
      <path d="M10 13h6" />
      <path d="M10 17h6" />
    </>
  ),
  review: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.5-4.5" />
    </>
  ),
  inbox: (
    <>
      <path d="M4 13 6.5 5h11L20 13v6H4v-6Z" />
      <path d="M4 13h4.5l1 2.5h5l1-2.5H20" />
    </>
  ),
  building: (
    <>
      <path d="M5 21V5h9v16" />
      <path d="M14 10h5v11" />
      <path d="M3 21h18" />
      <path d="M8 9h3" />
      <path d="M8 13h3" />
      <path d="M8 17h3" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  arrow: (
    <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 2.8 20h18.4L12 4Z" />
      <path d="M12 10v4.5" />
      <path d="M12 17.5v.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <path d="M12 8v.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </>
  ),
  external: (
    <>
      <path d="M13 5h6v6" />
      <path d="m19 5-8.5 8.5" />
      <path d="M17 14v5H5V7h5" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M4 10h16" />
      <path d="M8.5 3v4" />
      <path d="M15.5 3v4" />
    </>
  ),
  pause: (
    <>
      <path d="M9 5v14" />
      <path d="M15 5v14" />
    </>
  ),
  play: <path d="M8 5v14l11-7L8 5Z" />,
  bin: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V4h5v3" />
      <path d="m6.5 7 1 13h9l1-13" />
      <path d="M10.5 11v5" />
      <path d="M13.5 11v5" />
    </>
  ),
  pencil: (
    <>
      <path d="m4 20 1-4.5L16.5 4 20 7.5 8.5 19 4 20Z" />
      <path d="m14 6.5 3.5 3.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c5 5 5 12 0 17" />
      <path d="M12 3.5c-5 5-5 12 0 17" />
    </>
  ),
  out: (
    <>
      <path d="M14 4.5H5.5v15H14" />
      <path d="M10 12h10.5" />
      <path d="m17 8.5 3.5 3.5-3.5 3.5" />
    </>
  ),
  scissors: (
    <>
      <circle cx="7" cy="6.8" r="2.7" />
      <circle cx="7" cy="17.2" r="2.7" />
      <path d="M9.2 8.5 20 18" />
      <path d="M9.2 15.5 20 6" />
    </>
  ),
  bookmark: <path d="M7 4h10a1.500 1.500 0 0 1 1.500 1.500V20L12 15.800 5.500 20V5.500A1.500 1.500 0 0 1 7 4Z" />,
  shield: (
    <>
      <path d="m12 3.5 7.5 3v5c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9v-5Z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14.5v2" />
    </>
  ),
  /** Points onward: the next item, the next page. Mirrored in right-to-left layouts with `flip`. */
  next: <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  minus: <path d="M5 12h14" />,
  sound: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
      <path d="M15.5 9a4 4 0 0 1 0 6" />
      <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
      <path d="m16 9.5 5 5" />
      <path d="m21 9.5-5 5" />
    </>
  ),
  drag: (
    <>
      <path d="M9 6v.01" />
      <path d="M15 6v.01" />
      <path d="M9 12v.01" />
      <path d="M15 12v.01" />
      <path d="M9 18v.01" />
      <path d="M15 18v.01" />
    </>
  ),
  phone: (
    <>
      <rect x="7.5" y="3" width="9" height="18" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  desktop: (
    <>
      <rect x="3.5" y="5" width="17" height="11" rx="2" />
      <path d="M12 16v4" />
      <path d="M9 20h6" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof shapes;
export const iconNames = Object.keys(shapes) as IconName[];

/**
 * `flip` mirrors a directional icon (an arrow) in right-to-left layouts. Its size comes from a
 * class, or from `size` in pixels. A bolder `stroke` is for marks drawn small on colour.
 */
export function Icon({ name, size, className = size ? '' : 'size-5', flip = false, stroke = 1.75 }: { name: IconName; size?: number; className?: string; flip?: boolean; stroke?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${flip ? 'rtl:-scale-x-100' : ''} ${className}`}
    >
      {shapes[name]}
    </svg>
  );
}
