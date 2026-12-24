import { Icon as BaseIcon, type IconName } from '@/components/ui/icon';
import { LogoMark } from '@/components/ui/logo';
import { PlatformIcon as BasePlatformIcon } from '@/components/ui/platform-icon';
import type { Platform } from './data';

export type { IconName };
export { LogoMark as Mark };

/** The shared icons, sized in pixels. Arrows follow the reading direction, and «play» is solid. */
export function Icon({ name, size = 20, strokeWidth, className = '' }: { name: IconName; size?: number; strokeWidth?: number; className?: string }) {
  const onward = name === 'arrow' || name === 'next';
  return <BaseIcon name={name} size={size} flip={onward} stroke={strokeWidth ?? (name === 'pause' || name === 'drag' ? 2.8 : 1.75)} className={`${name === 'play' ? 'fill-current' : ''} ${className}`} />;
}
export function PlatformIcon({ name, size = 16, className = '' }: { name: Platform; size?: number; className?: string }) {
  return <BasePlatformIcon platform={name} size={size} className={className} />;
}
