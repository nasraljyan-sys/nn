/**
 * The letter that presses a button, beside its label. Only where there is a keyboard (a fine
 * pointer) and while the letters are on; read out by `aria-keyshortcuts` on the button itself.
 */
export function KeyHint({ letter }: { letter: string }) {
  return (
    <kbd aria-hidden="true" dir="ltr" className="font-sans text-micro hidden min-w-5 items-center justify-center rounded-[5px] px-1 py-0.5 leading-none font-semibold opacity-75 ring-1 ring-current/40 ring-inset in-data-[keys=off]:hidden lg:pointer-fine:inline-flex">
      {letter}
    </kbd>
  );
}
