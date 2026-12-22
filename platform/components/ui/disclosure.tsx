'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { usePathname } from '@/lib/i18n/navigation';
import { Icon } from './icon';

/**
 * A menu button that shows and hides a block (the navigation on small screens). It closes
 * when the page changes and on Escape. From `showFrom` up the block is always shown and
 * the button disappears.
 */
export function Disclosure({
  openLabel,
  closeLabel,
  showFrom,
  buttonClassName = '',
  panelClassName = '',
  children,
}: {
  openLabel: string;
  closeLabel: string;
  showFrom: 'md' | 'desk';
  buttonClassName?: string;
  /** Layout of the block while it is open on a small screen. */
  panelClassName?: string;
  children: ReactNode;
}) {
  const id = useId();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const hideButton = showFrom === 'md' ? 'md:hidden' : 'desk:hidden';
  const showPanel = showFrom === 'md' ? 'md:contents' : 'desk:contents';
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={`text-small inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-3 font-semibold ${hideButton} ${buttonClassName}`}
      >
        <Icon name={open ? 'close' : 'menu'} />
        {open ? closeLabel : openLabel}
      </button>
      <div id={id} className={`${open ? panelClassName : 'hidden'} ${showPanel}`}>
        {children}
      </div>
    </>
  );
}
