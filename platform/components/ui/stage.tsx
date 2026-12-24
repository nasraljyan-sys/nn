import type { ReactNode } from 'react';
import { surfaceClass } from './card';

/**
 * The first surface of a screen: it carries the screen's key number or state, and its one
 * primary button. There is one per screen. White, with a hairline, on the dashboards; `ink` is
 * for the head of one campaign and for the public pages, where what stands on it is written
 * in `text-surface` and `text-blue-on`.
 *
 * `title` is the page's `h1` unless `titleAs="h2"` is passed (when the page heading sits
 * above the stage, as on the dashboards).
 */
export function Stage({
  eyebrow,
  title,
  titleAs = 'h1',
  compact = false,
  tone = 'surface',
  aside,
  children,
}: {
  eyebrow?: ReactNode;
  title?: string;
  titleAs?: 'h1' | 'h2';
  /** Less room around it, for dense screens such as the agency's. */
  compact?: boolean;
  tone?: 'surface' | 'ink';
  /** What stands beside the text on wide screens: a chart, the next step. A hairline parts the two. */
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const Title = titleAs;
  const ink = tone === 'ink';
  const pad = compact ? 'p-4 md:p-5' : 'p-4 md:p-6';
  return (
    <section className={`grid ${ink ? 'min-w-0 overflow-hidden rounded-card bg-ink text-surface' : surfaceClass} ${aside ? 'desk:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]' : ''}`}>
      <div className={`flex min-w-0 flex-col gap-3 ${pad}`}>
        {eyebrow ? <div className={`text-label font-semibold ${ink ? 'text-blue-on' : 'text-muted'}`}>{eyebrow}</div> : null}
        {title ? <Title className={titleAs === 'h1' ? 't-h2' : 't-h3'}>{title}</Title> : null}
        {children}
      </div>
      {aside ? (
        <div className={`flex min-w-0 flex-col justify-end border-t desk:border-s desk:border-t-0 ${ink ? 'border-surface/14' : 'border-line-soft'} ${pad}`}>{aside}</div>
      ) : null}
    </section>
  );
}
