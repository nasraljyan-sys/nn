import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';

/**
 * What the queues of money share: the names above the columns on wide screens, the strip that
 * opens a group of rows, and the two pairs of hands that a payment goes through.
 */

/** The names of the columns, for the eye: each row says the same words to a screen reader. */
export function QueueHead({ className, names }: { /** The row's own grid. */ className: string; names: string[] }) {
  return (
    <div aria-hidden="true" className={`text-micro hidden border-b border-line px-5 py-2.5 font-medium text-muted desk:grid ${className}`}>
      {names.map((name, index) => (
        <span key={index}>{name}</span>
      ))}
    </div>
  );
}

/** Opens a group of rows inside one surface: what they wait for, how many, and their sum. */
export function QueueGroup({ title, count, sum }: { title: string; count?: string; sum?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line-soft bg-paper px-4 py-2 md:px-5">
      <h2 className="t-h4 flex items-baseline gap-2">
        {title}
        {count ? <span className="num text-label font-semibold text-muted">{count}</span> : null}
      </h2>
      {sum ? <span className="text-small text-muted">{sum}</span> : null}
    </div>
  );
}

export interface Step {
  /** Read out, and shown when `by` is not known yet and there is something to say. */
  label: string;
  by: string | null;
  when?: ReactNode;
}

/** The first pair of hands, then the second: a full mark is a step somebody took, a dashed one still waits. */
export function TwoSteps({ steps, named = false }: { steps: Step[]; /** Writes what each person did beside their name, where no column says it. */ named?: boolean }) {
  return (
    <ol className="flex min-w-0 flex-col gap-1.5">
      {steps.map((step, index) => (
        <li key={index} className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`relative grid size-6.5 shrink-0 place-items-center rounded-full font-display text-[13px] leading-none font-extrabold ${
              step.by === null ? 'border border-dashed border-muted/60 text-muted' : index === 0 ? 'bg-ink text-surface' : 'bg-blue-600 text-surface'
            }`}
          >
            {step.by === null ? index + 1 : step.by.trim().slice(0, 1) || '·'}
            {index > 0 ? <span className={`absolute start-1/2 bottom-full h-1.5 border-s ${step.by === null ? 'border-dashed border-muted/60' : 'border-ink'}`} /> : null}
          </span>
          <span className="text-label min-w-0 leading-snug">
            {step.by === null ? (
              <span className="text-muted">{step.label}</span>
            ) : (
              <>
                <span className={named ? 'text-muted' : 'sr-only'}>{step.label} </span>
                <bdi className="font-semibold">{step.by}</bdi>
                {step.when ? <span className="text-micro block text-muted">{step.when}</span> : null}
              </>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

const tones = { wait: 'text-wait-fg', no: 'text-no-fg', ok: 'text-ok-fg', quiet: 'font-normal text-muted' } as const;

/** Why something stops here, or that it fits: a sign and a sentence, without a box around them. */
export function Mark({ tone, icon, children }: { tone: keyof typeof tones; icon: IconName; children: ReactNode }) {
  return (
    <p className={`text-label flex min-w-0 items-start gap-1.5 font-semibold ${tones[tone]}`}>
      <Icon name={icon} className="mt-0.5 size-4" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
