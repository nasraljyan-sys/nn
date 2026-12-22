import type { ReactNode } from 'react';

/**
 * The screen's one blue stage (design system §1, §4.2): it carries the screen's key number
 * or state. There is exactly one per screen, and one white button at most on it.
 *
 * `title` is the page's `h1` unless `titleAs="h2"` is passed (when the page heading sits
 * above the stage, as on the dashboards).
 */
export function Stage({
  eyebrow,
  title,
  titleAs = 'h1',
  compact = false,
  aside,
  children,
}: {
  eyebrow?: ReactNode;
  title?: string;
  titleAs?: 'h1' | 'h2';
  /** A lower stage, for dense screens such as the agency's (design system §9). */
  compact?: boolean;
  /** A white card or a chart placed beside the text on wide screens. */
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const Title = titleAs;
  return (
    <section
      className={`grid min-w-0 gap-6 rounded-stage bg-blue-600 text-surface ${compact ? 'p-[clamp(16px,3vw,28px)]' : 'p-[clamp(20px,4vw,40px)]'} ${aside ? 'desk:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] desk:items-end' : ''}`}
    >
      <div className="flex min-w-0 flex-col gap-3">
        {eyebrow ? <div className="text-small font-semibold text-blue-on">{eyebrow}</div> : null}
        {title ? <Title className={compact ? 't-h2' : 't-h1'}>{title}</Title> : null}
        {children}
      </div>
      {aside ? <div className="min-w-0">{aside}</div> : null}
    </section>
  );
}
