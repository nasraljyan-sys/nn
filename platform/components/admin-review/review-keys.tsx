'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/ui/button';
import { dialogActionsClass, dialogBodyClass, dialogClass } from '@/components/ui/dialog';

/** The letters, in the order they are listed. Each presses whatever on the page carries it as its `aria-keyshortcuts`. */
const letters = ['O', 'A', 'E', 'R', 'N'] as const;
const store = 'review-keys';
const changed = 'review-keys-changed';

function watch(tell: () => void) {
  window.addEventListener('storage', tell);
  window.addEventListener(changed, tell);
  return () => {
    window.removeEventListener('storage', tell);
    window.removeEventListener(changed, tell);
  };
}
const isOn = () => {
  try {
    return window.localStorage.getItem(store) !== 'off';
  } catch {
    return true;
  }
};
const turn = (on: boolean) => {
  try {
    window.localStorage.setItem(store, on ? 'on' : 'off');
  } catch {
    // A browser that keeps nothing keeps the letters on.
  }
  window.dispatchEvent(new Event(changed));
};

/**
 * The keyboard of the review screen, for somebody who decides on many clips in a row. A letter
 * only presses a button that is on the page, so it can do nothing the page does not offer, and
 * every decision still asks before it is recorded. Letters are read by their place on the
 * keyboard, so an Arabic layout works the same; they are ignored while something is typed or a
 * dialog is open, and can be turned off (WCAG 2.1.4).
 */
export function ReviewKeys() {
  const t = useTranslations('adminReview.keys');
  const dialog = useRef<HTMLDialogElement>(null);
  const on = useSyncExternalStore(watch, isOn, () => true);

  useEffect(() => {
    if (!on) {
      document.documentElement.dataset.keys = 'off';
      return () => {
        delete document.documentElement.dataset.keys;
      };
    }
    const press = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (document.querySelector('dialog[open]')) return;
      if (event.code === 'Slash' && event.shiftKey) {
        event.preventDefault();
        dialog.current?.showModal();
        return;
      }
      const letter = letters.find((name) => event.code === `Key${name}`);
      const target = letter && !event.shiftKey ? document.querySelector<HTMLElement>(`main [aria-keyshortcuts="${letter}"]`) : null;
      if (!target) return;
      event.preventDefault();
      target.click();
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, [on]);

  return (
    <span className="hidden lg:pointer-fine:inline-flex">
      <button type="button" aria-haspopup="dialog" className={buttonClass('text', 'text-small text-muted hover:text-blue-700')} onClick={() => dialog.current?.showModal()}>
        {t('open')}
        <kbd aria-hidden="true" className="font-sans text-micro inline-flex size-5 items-center justify-center rounded-[5px] leading-none ring-1 ring-current/40 ring-inset">
          ?
        </kbd>
      </button>
      <dialog ref={dialog} aria-labelledby="review-keys" className={dialogClass}>
        <div className={dialogBodyClass}>
          <h2 id="review-keys" className="t-h3">
            {t('open')}
          </h2>
          <dl className="text-body flex flex-col divide-y divide-line-soft">
            {[...letters, '?' as const].map((name) => (
              <div key={name} className="flex items-center justify-between gap-4 py-2">
                <dt>{t(`press.${name === '?' ? 'help' : name}`)}</dt>
                <dd>
                  <kbd dir="ltr" className="font-sans text-label inline-flex size-7 items-center justify-center rounded-[6px] font-semibold ring-1 ring-line ring-inset">
                    {name}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
          <label className="text-body flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={on} onChange={(event) => turn(event.target.checked)} className="size-5 accent-blue-600" />
            {t('on')}
          </label>
          <div className={dialogActionsClass}>
            <button type="button" className={buttonClass('secondary')} onClick={() => dialog.current?.close()}>
              {t('close')}
            </button>
          </div>
        </div>
      </dialog>
    </span>
  );
}
