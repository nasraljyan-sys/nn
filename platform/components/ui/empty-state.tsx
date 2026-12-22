import type { ReactNode } from 'react';
import { Icon, type IconName } from './icon';

/**
 * An empty area never stays blank: one sentence says why it is empty, and one button
 * says what to do next (design system §4.1).
 */
export function EmptyState({
  icon = 'inbox',
  title,
  body,
  action,
  level = 2,
}: {
  icon?: IconName;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  level?: 2 | 3;
}) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line bg-surface p-[clamp(20px,4vw,32px)]">
      <span className="flex size-11 items-center justify-center rounded-control bg-blue-100 text-blue-700">
        <Icon name={icon} />
      </span>
      <Heading className="t-h3">{title}</Heading>
      {body ? <div className="text-body max-w-[60ch] text-muted">{body}</div> : null}
      {action}
    </div>
  );
}
