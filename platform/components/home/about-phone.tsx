'use client';

import { useApp } from './app';
import { cx } from './kit';

/** One of our dashboards as it looks on a phone. `alt` empty when the words beside it already say the same; `first` where it stands at the top of its page. */
export function PhoneShot({ screen, alt, first = false, className = '' }: { screen: 'overview' | 'wallet'; alt: string; first?: boolean; className?: string }) {
  const { lang } = useApp();
  return (
    <span className={cx('block rounded-stage bg-ink p-1.5 shadow-clip ring-1 ring-surface/25', className)}>
      <img src={`/media/m-${screen}-${lang}.webp`} alt={alt} width={780} height={1560} loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} decoding="async" className="aspect-[1/2] w-full rounded-card bg-paper object-cover object-top" />
    </span>
  );
}
