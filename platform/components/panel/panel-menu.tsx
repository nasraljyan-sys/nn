'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, usePathname } from '@/lib/i18n/navigation';
import { wideDialogClass } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { LogoMark, Wordmark } from '@/components/ui/logo';
import { tabClass } from './tab-class';

/**
 * «More», the last place of the bar at the bottom of a phone: every section of the panel in
 * the browser's own modal dialog. It closes when a section is chosen, when the page changes,
 * on Escape, and on a press outside it.
 */
export function PanelMenu({ label, title, closeLabel, marked, current, children }: { label: string; title: string; closeLabel: string; /** Something in there waits. */ marked: boolean; /** The open section is one of those in there. */ current: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => dialog.current?.close(), [pathname]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        className={`${tabClass} ${current ? 'text-blue-700' : 'text-muted'}`}
      >
        <span className="relative">
          <Icon name="menu" className="size-[22px]" />
          {marked ? <span aria-hidden="true" className="absolute -end-1 -top-0.5 size-2 rounded-full bg-blue-600" /> : null}
        </span>
        {label}
      </button>
      {/* The press outside is a shortcut: the close button and Escape do the same. */}
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current || (event.target as HTMLElement).closest('a')) dialog.current?.close();
        }}
        className={wideDialogClass}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line-soft bg-surface py-1.5 ps-5 pe-2">
          <h2 className="t-h3">{title}</h2>
          <button type="button" aria-label={closeLabel} onClick={() => dialog.current?.close()} className="inline-flex size-11 items-center justify-center rounded-control hover:bg-line-soft">
            <Icon name="close" />
          </button>
        </div>
        <div className="flex flex-col gap-4 p-3 pb-[max(16px,env(safe-area-inset-bottom))]">{children}</div>
      </dialog>
    </>
  );
}

/** On phones the top bar carries the logo while the page's own heading shows, and the small mark with the page's name once that has scrolled away. */
export function TopTitle({ brand, href }: { brand: string; href: string }) {
  const pathname = usePathname();
  const [gone, setGone] = useState<string | null>(null);
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>('#main h1');
    if (!heading) return;
    const watch = new IntersectionObserver(([entry]) => setGone(entry && !entry.isIntersecting && entry.boundingClientRect.top < 200 ? heading.innerText : null), { rootMargin: '-84px 0px 0px' });
    watch.observe(heading);
    return () => {
      watch.disconnect();
      setGone(null);
    };
  }, [pathname]);
  return (
    <>
      <Link href={href} aria-label={brand} className="-ms-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control px-2 text-blue-600">
        {gone ? <LogoMark /> : <Wordmark className="h-7 w-auto" />}
      </Link>
      {/* The heading is read where it stands: here it is for the eye. */}
      {gone ? <span aria-hidden="true" className="min-w-0 truncate font-display text-[19px] leading-tight font-black">{gone}</span> : null}
    </>
  );
}

/** A long menu opens with the open section in sight. */
export function KeepInSight({ children, className }: { children: ReactNode; className: string }) {
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    const on = box.current?.querySelector<HTMLElement>('[aria-current=page]');
    if (!box.current || !on) return;
    const { top, bottom } = box.current.getBoundingClientRect();
    const at = on.getBoundingClientRect();
    if (at.bottom > bottom - 28) box.current.scrollTop += at.bottom - bottom + 40;
    else if (at.top < top) box.current.scrollTop += at.top - top - 40;
  }, [pathname]);
  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}
