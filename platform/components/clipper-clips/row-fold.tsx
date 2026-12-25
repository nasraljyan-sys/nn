'use client';

import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui/icon';

const Fold = createContext<{ id: string; open: boolean; toggle: () => void } | null>(null);

/** One line of a list that opens: the button stands inside the line (`RowFoldButton`), what it opens under it (`RowFoldPanel`). */
export function RowFold({ children }: { children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <Fold.Provider value={{ id, open, toggle: () => setOpen((now) => !now) }}>{children}</Fold.Provider>;
}

export function RowFoldButton({ label }: { /** Names the line it opens: "Details: …". */ label: string }) {
  const fold = useContext(Fold);
  if (!fold) return null;
  return (
    <button type="button" aria-expanded={fold.open} aria-controls={fold.id} onClick={fold.toggle} className="inline-flex size-11 items-center justify-center rounded-control text-muted hover:bg-line-soft hover:text-ink">
      <Icon name="chevron" className={`size-5 transition-transform duration-150 ${fold.open ? 'rotate-180' : ''}`} />
      <span className="sr-only">{label}</span>
    </button>
  );
}

export function RowFoldPanel({ children }: { children: ReactNode }) {
  const fold = useContext(Fold);
  return (
    <div id={fold?.id} hidden={!fold?.open} className="animate-enter">
      {children}
    </div>
  );
}
