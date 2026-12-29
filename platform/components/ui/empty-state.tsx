import type { ReactNode } from 'react';
import { surfaceClass } from './card';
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
    <div className={`${surfaceClass} flex flex-col items-center gap-2 px-6 py-12 text-center`}>
      <Icon name={icon} className="size-7 text-blue-600" />
      <Heading className="t-h4 mt-1">{title}</Heading>
      {body ? <div className="text-small max-w-[52ch] text-muted">{body}</div> : null}
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}
