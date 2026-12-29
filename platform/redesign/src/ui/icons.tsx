import type { SVGProps } from 'react';
import type { Platform } from '@/data/demo';

/** One stroke set, 24-unit grid, 1.75 stroke. `flip` marks icons that point somewhere. */
const paths = {
  play: { d: 'M8 5.5v13l10.5-6.5z', fill: true },
  pause: { d: 'M8 5.5v13M16 5.5v13', w: 3 },
  sound: { d: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11' },
  mute: { d: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5' },
  arrow: { d: 'M5 12h14M13 6l6 6-6 6', flip: true },
  chevron: { d: 'M9.5 5.5L16 12l-6.5 6.5', flip: true },
  down: { d: 'M5.5 9.5L12 16l6.5-6.5' },
  external: { d: 'M14 5h5v5M19 5l-8.5 8.5M17 13.5V19H5V7h5.5' },
  check: { d: 'M5 12.5l4.5 4.5L19 7.5' },
  x: { d: 'M6 6l12 12M18 6L6 18' },
  edit: { d: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4' },
  plus: { d: 'M12 5v14M5 12h14' },
  minus: { d: 'M5 12h14' },
  search: { d: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.5' },
  filter: { d: 'M4 6.5h16M7 12h10M10 17.5h4' },
  sort: { d: 'M8 5v14M8 19l-3.5-3.5M8 19l3.5-3.5M16 19V5M16 5l-3.5 3.5M16 5l3.5 3.5' },
  menu: { d: 'M4 7h16M4 12h16M4 17h16' },
  more: { d: 'M6 12h.01M12 12h.01M18 12h.01', w: 3 },
  bell: { d: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4' },
  home: { d: 'M4 11l8-6.5 8 6.5v8.5h-5.5v-6h-5v6H4z' },
  grid: { d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  megaphone: { d: 'M4 10v4h3l9 4.5v-13L7 10zM19 9.5v5M7 14l1 5.5h3L10 15' },
  clip: { d: 'M7 3.5h10v17H7zM10.5 9v6l4.5-3z' },
  chart: { d: 'M5 20V11M10 20V6M15 20v-7M20 20V4' },
  receipt: { d: 'M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9 8.5h6M9 12h6' },
  message: { d: 'M4 5h16v11H11l-4 3.5V16H4z' },
  users: { d: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 5a3.3 3.3 0 0 1 0 6.3M18 14.5c2 .7 3.2 2.4 3.5 5' },
  user: { d: 'M12 11.5a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM4.5 20c.6-3.8 3.4-6 7.5-6s6.9 2.2 7.5 6' },
  wallet: { d: 'M4 7h14.5v12H4zM4 7l11-3v3M15 13h.01' },
  link: { d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 1 0 11 18.700l1-1' },
  book: { d: 'M5 4.500h6.500V19.500H5zM11.500 4.500H19V19.500h-7.500' },
  support: { d: 'M4.500 13v-1a7.500 7.500 0 0 1 15 0v1M4.500 13H8v5H5.500a1 1 0 0 1-1-1zM19.500 13H16v5h2.500a1 1 0 0 0 1-1z' },
  flag: { d: 'M5.500 21V4M5.500 5H18l-2.500 4L18 13H5.500' },
  scale: { d: 'M12 4v16M7.500 20h9M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z' },
  gift: { d: 'M4 9.500h16V13H4zM5.500 13h13v7.500h-13zM12 9.500v11M12 9.500C8 9.500 7 4 10 4c1.500 0 2 2.500 2 5.500zM12 9.500c4 0 5-5.500 2-5.500-1.500 0-2 2.500-2 5.500z' },
  upload: { d: 'M12 16V5M7.500 9L12 4.500 16.500 9M4.500 15.500v4h15v-4' },
  table: { d: 'M4 5h16v14H4zM4 10h16M4 14.500h16M10 10v9' },
  sliders: { d: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600zM9 19.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600z' },
  shield: { d: 'M12 3.500l7.500 3v5c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9v-5zM8.500 12l2.500 2.500 4.500-5' },
  clock: { d: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM12 7.500V12l3 2' },
  eye: { d: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  eyeOff: { d: 'M4 4l16 16M9.500 6A9.500 9.500 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6 8a17 17 0 0 0-3.500 4S6 18.500 12 18.500a9 9 0 0 0 3.500-.7' },
  copy: { d: 'M9 9h11v11H9zM5 15H4V4h11v1' },
  scissors: { d: 'M7 9.500a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400zM7 19.900a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400zM9.200 8.500L20 18M9.200 15.500L20 6' },
  inbox: { d: 'M4 5h16v14H4zM4 13.500h4.500L10 16h4l1.500-2.500H20' },
  building: { d: 'M5 20.500V4h9v16.500M14 9.500h5v11M3 20.500h18M8 8h3M8 12h3M8 16h3' },
  info: { d: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM12 11v5M12 8h.01' },
  alert: { d: 'M12 4l9 16H3zM12 10v4.500M12 17.300h.01' },
  drag: { d: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', w: 2.6 },
  globe: { d: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17' },
  phone: { d: 'M7.500 3h9v18h-9zM11 18h2' },
  desktop: { d: 'M3.500 5h17v11h-17zM9 20h6M12 16v4' },
  calendar: { d: 'M4.500 6h15v14h-15zM4.500 10.500h15M8.500 3.500V8M15.500 3.500V8' },
  thumbUp: { d: 'M7 11v9H4v-9zM7 11l4-7c1.500 0 2.500 1 2 3l-.7 3H19l-1.500 10H7' },
  thumbDown: { d: 'M7 13V4H4v9zM7 13l4 7c1.500 0 2.500-1 2-3l-.7-3H19L17.500 4H7' },
  bin: { d: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13' },
  star: { d: 'M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z' },
} as const satisfies Record<string, { d: string; fill?: boolean; w?: number; flip?: boolean }>;
export type IconName = keyof typeof paths;

export function Icon({ name, size = 20, className = '', ...rest }: { name: IconName; size?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  const icon: { d: string; fill?: boolean; w?: number; flip?: boolean } = paths[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={`shrink-0 ${icon.flip ? 'dir-flip' : ''} ${className}`}
      fill={icon.fill ? 'currentColor' : 'none'} stroke={icon.fill ? 'none' : 'currentColor'} strokeWidth={icon.w ?? 1.75} strokeLinecap="round" strokeLinejoin="round" {...rest}>
      <path d={icon.d} />
    </svg>
  );
}

/** Platform glyphs, used only to say where a clip was posted (simple-icons, CC0). */
const glyph: Record<Platform, string> = {
  tiktok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  instagram: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z',
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.070 0 12 0 12s0 3.930.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.930 24 12 24 12s0-3.930-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
};
export function PlatformIcon({ name, size = 16, className = '' }: { name: Platform; size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={`shrink-0 ${className}`}><path d={glyph[name]} /></svg>;
}

/** The existing mark: a blue tile with the diagonal cut. */
export function Mark({ size = 32, onBlue = false }: { size?: number; onBlue?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="9" className={onBlue ? 'fill-surface' : 'fill-blue-600'} />
      <path d="M11 23 21 9" className={onBlue ? 'stroke-blue-600' : 'stroke-surface'} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
