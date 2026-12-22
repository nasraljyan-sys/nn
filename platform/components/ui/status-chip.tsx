import type { ReactNode } from 'react';

export type ChipTone = 'ok' | 'wait' | 'no' | 'info' | 'mute';

const tones: Record<ChipTone, string> = {
  ok: 'bg-ok-bg text-ok-fg',
  wait: 'bg-wait-bg text-wait-fg',
  no: 'bg-no-bg text-no-fg',
  info: 'bg-info-bg text-info-fg',
  mute: 'bg-mute-bg text-mute-fg',
};

/** A status is always carried by text, never by colour alone (design system §6). */
export function StatusChip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return (
    <span
      className={`text-label inline-flex items-center rounded-chip px-2.5 py-1 font-semibold whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
