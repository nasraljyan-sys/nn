import type { ReactNode } from 'react';
import { ClipThumb } from './clip-thumb';

/**
 * One clip waiting for a decision (design system §4.2): who published it and where, a link
 * to watch it, and the decisions. The decisions are passed in as `actions` — accept,
 * request an edit, reject — because who may decide differs by screen; rejecting and
 * requesting an edit always go through a dialog that asks for a reason (BR-3.5).
 */
export function ReviewRow({
  thumbLabel,
  title,
  meta,
  link,
  status,
  actions,
}: {
  thumbLabel: string;
  title: ReactNode;
  meta: ReactNode;
  link?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line-soft py-3 last:border-0">
      <ClipThumb label={thumbLabel} />
      <div className="flex min-w-[min(100%,12rem)] flex-1 flex-col gap-0.5">
        <span className="text-body font-semibold">{title}</span>
        <span className="text-label text-muted">{meta}</span>
        {link}
      </div>
      {status}
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </li>
  );
}
