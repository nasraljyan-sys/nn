/**
 * How every `<dialog>` is drawn: a sheet at the bottom of a phone, within reach of the thumb,
 * and a centred window from 768px. The browser's own modal does the rest: focus moves in and
 * stays in, Escape closes it, and focus returns to the button that opened it.
 */
const base =
  'mx-0 mt-auto mb-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-stage bg-surface p-0 text-start text-ink shadow-float backdrop:animate-fade backdrop:bg-scrim open:animate-sheet md:m-auto md:rounded-stage';

export const dialogClass = `${base} md:w-[min(92vw,500px)]`;
/** For lists, menus and anything wider than a question. */
export const wideDialogClass = `${base} md:w-[min(94vw,880px)]`;
/** The body of a dialog that asks something. */
export const dialogBodyClass = 'flex flex-col gap-4 p-5 pb-[max(20px,env(safe-area-inset-bottom))] md:p-6';
/** Its buttons: side by side on phones and equally wide, at the end of the line on wider screens. */
export const dialogActionsClass = 'grid grid-cols-2 gap-2 pt-2 md:flex md:flex-wrap md:justify-end';
