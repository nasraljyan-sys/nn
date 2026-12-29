'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from '@/lib/i18n/navigation';
import { Icon } from '@/components/ui/icon';

/**
 * Which campaign a screen speaks of: a button that opens a short list of links. It closes on a
 * choice, on Escape and on a press or a step outside it. `field` makes it a line of its own,
 * where the choice comes before everything else on a phone.
 */
export function ScopePicker({ label, title, items, field = false }: { /** What the button says. */ label: ReactNode; field?: boolean; /** The name of the list. */ title: string; items: { href: string; name: ReactNode; note?: ReactNode; current: boolean; key: string }[] }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => {
      if (event.target instanceof Node && !box.current?.contains(event.target)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`text-small min-h-11 items-center gap-1.5 rounded-control font-semibold transition-colors duration-150 ${field ? 'flex w-full justify-between bg-surface px-3.5 text-start ring-1 ring-line hover:bg-line-soft' : '-ms-2 inline-flex px-2 text-blue-700 hover:bg-blue-100 md:min-h-9'}`}
      >
        <span className="min-w-0 truncate">{label}</span>
        <Icon name="chevron" className={`size-4.5 shrink-0 transition-transform duration-100 ${open ? 'rotate-180' : ''}`} />
      </button>
      <nav id={id} aria-label={title} hidden={!open} className={`absolute start-0 top-full z-30 mt-1 animate-enter rounded-card bg-surface p-1.5 shadow-float ring-1 ring-line ${field ? 'w-full' : 'w-[min(340px,calc(100vw-32px))]'}`}>
        <ul className="flex max-h-[60dvh] flex-col overflow-y-auto">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                scroll={false}
                aria-current={item.current ? 'true' : undefined}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center gap-3 rounded-control px-3 py-2 transition-colors duration-100 hover:bg-line-soft aria-[current=true]:bg-blue-100"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-small truncate font-semibold">{item.name}</span>
                  {item.note ? <span className="text-micro text-muted">{item.note}</span> : null}
                </span>
                {item.current ? <Icon name="check" className="size-4.5 text-blue-700" /> : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
