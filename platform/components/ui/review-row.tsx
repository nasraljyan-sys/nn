import type { ReactNode } from 'react';
import type { Platform } from '@/lib/campaigns/types';
import { ClipThumb } from './clip-thumb';

/**
 * One clip in a list (design system §4.2): who published it and where, a link to watch it,
 * its state, and what can be done. The decisions are passed in as `actions` — accept, request
 * an edit, reject — because who may decide differs by screen; rejecting and requesting an edit
 * always go through a dialog that asks for a reason (BR-3.5).
 */
export function ReviewRow({
  thumbLabel,
  platform,
  seed,
  title,
  meta,
  link,
  status,
  actions,
}: {
  thumbLabel: string;
  platform?: Platform;
  seed?: string;
  title: ReactNode;
  meta: ReactNode;
  link?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-line-soft py-3.5 last:border-0 md:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,1fr)_auto]">
      <ClipThumb label={thumbLabel} platform={platform} seed={seed} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-body leading-snug font-semibold">{title}</span>
        <span className="text-label text-muted">{meta}</span>
        {link}
      </div>
      {status ? <div className="col-start-2 min-w-0 md:col-start-auto">{status}</div> : null}
      {actions ? <div className="col-span-2 flex flex-wrap items-center gap-2 *:max-md:flex-1 md:col-span-1 md:col-start-4 md:justify-end">{actions}</div> : null}
    </li>
  );
}
