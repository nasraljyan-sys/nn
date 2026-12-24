'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './icon';

export type ToastTone = 'ok' | 'no' | 'info';
interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

const ToastContext = createContext<((tone: ToastTone, message: string) => void) | null>(null);

const tones: Record<ToastTone, { box: string; mark: string; icon: IconName }> = {
  ok: { box: 'bg-ink text-surface', mark: 'text-blue-300', icon: 'check' },
  no: { box: 'bg-no-bg text-no-fg', mark: '', icon: 'alert' },
  info: { box: 'bg-ink text-surface', mark: 'text-blue-300', icon: 'info' },
};

/**
 * Short messages about something that just happened (design system §4.1): success, error,
 * information. They are announced to screen readers — errors at once, the rest politely —
 * and each has a close button. Success and information leave on their own after a few
 * seconds; an error stays until it is closed, so it cannot be missed.
 */
export function ToastProvider({ closeLabel, children }: { closeLabel: string; children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);
  const show = useCallback(
    (tone: ToastTone, message: string) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, tone, message }]);
      if (tone !== 'no') window.setTimeout(() => dismiss(id), 6000);
    },
    [dismiss],
  );
  const polite = useMemo(() => toasts.filter((toast) => toast.tone !== 'no'), [toasts]);
  const urgent = useMemo(() => toasts.filter((toast) => toast.tone === 'no'), [toasts]);

  const render = (toast: Toast) => (
    <div
      key={toast.id}
      className={`text-small pointer-events-auto flex animate-enter items-start gap-3 rounded-control px-4 py-3 font-semibold shadow-float ${tones[toast.tone].box}`}
    >
      <Icon name={tones[toast.tone].icon} className={`mt-0.5 size-5 ${tones[toast.tone].mark}`} />
      <span className="min-w-0 flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label={closeLabel}
        className="-my-2 -me-2 flex size-11 shrink-0 items-center justify-center rounded-control"
      >
        <Icon name="close" className="size-4" />
      </button>
    </div>
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-60 flex flex-col items-center gap-2 p-4 pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-6">
        <div role="status" aria-live="polite" className="flex w-full max-w-[440px] flex-col gap-2">
          {polite.map(render)}
        </div>
        <div role="alert" aria-live="assertive" className="flex w-full max-w-[440px] flex-col gap-2">
          {urgent.map(render)}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

/** `toast('ok', '…')` from any client component under the provider. */
export function useToast(): (tone: ToastTone, message: string) => void {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast needs a ToastProvider above it');
  return show;
}
