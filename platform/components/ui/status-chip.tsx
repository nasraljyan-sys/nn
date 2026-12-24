import type { ReactNode } from 'react';

export type ChipTone = 'ok' | 'wait' | 'no' | 'info' | 'mute';

const tones: Record<ChipTone, string> = {
  ok: 'bg-ok-bg text-ok-fg',
  wait: 'bg-wait-bg text-wait-fg',
  no: 'bg-no-bg text-no-fg',
  info: 'bg-info-bg text-info-fg',
  mute: 'bg-mute-bg text-mute-fg',
};

/** A status is always carried by text, never by colour alone (design system §6): the dot only repeats it. */
export function StatusChip({ tone, dot = true, children }: { tone: ChipTone; /** Off for a label that is not a state, such as a platform's name. */ dot?: boolean; children: ReactNode }) {
  return (
    <span
      className={`text-micro inline-flex min-h-6 items-center gap-1.5 rounded-chip px-2 py-0.5 font-semibold whitespace-nowrap ${tones[tone]}`}
    >
      {dot ? <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}
