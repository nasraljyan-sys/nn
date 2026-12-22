import type { ReactNode } from 'react';

export type AlertTone = 'no' | 'ok' | 'info' | 'wait';

const tones: Record<AlertTone, string> = {
  no: 'bg-no-bg text-no-fg',
  ok: 'bg-ok-bg text-ok-fg',
  info: 'bg-info-bg text-info-fg',
  wait: 'bg-wait-bg text-wait-fg',
};

/** A message about the whole form or page. Errors are announced at once; the rest politely. */
export function Alert({ tone, children }: { tone: AlertTone; children: ReactNode }) {
  return (
    <div
      role={tone === 'no' ? 'alert' : 'status'}
      className={`text-small rounded-control px-4 py-3 font-semibold ${tones[tone]}`}
    >
      {children}
    </div>
  );
}
