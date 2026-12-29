import type { ReactNode } from 'react';
import { Icon, type IconName } from './icon';

export type AlertTone = 'no' | 'ok' | 'info' | 'wait';

const tones: Record<AlertTone, { box: string; icon: IconName }> = {
  no: { box: 'bg-no-bg text-no-fg', icon: 'alert' },
  ok: { box: 'bg-ok-bg text-ok-fg', icon: 'check' },
  info: { box: 'bg-info-bg text-info-fg', icon: 'info' },
  wait: { box: 'bg-wait-bg text-wait-fg', icon: 'clock' },
};

/** A message about the whole form or page. Errors are announced at once; the rest politely. */
export function Alert({ tone, children }: { tone: AlertTone; children: ReactNode }) {
  return (
    <div
      role={tone === 'no' ? 'alert' : 'status'}
      className={`text-small flex items-start gap-2.5 rounded-control px-4 py-3 font-semibold ${tones[tone].box}`}
    >
      <Icon name={tones[tone].icon} className="mt-0.5 size-[18px]" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
