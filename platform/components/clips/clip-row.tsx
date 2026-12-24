import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Platform } from '@/lib/campaigns/types';
import { ReviewRow } from '@/components/ui/review-row';
import { ClipLink } from './clip-link';

/**
 * One clip in a list, for all three dashboards: rows sit in a `ul` inside a `Card`. `title`
 * and `meta` stand inside a line, so they take text, chips' words and `Handle`, not blocks.
 */
export async function ClipRow({ platform, url, title, meta, chips, actions }: { platform: Platform; url: string; title: ReactNode; meta: ReactNode; chips?: ReactNode; actions?: ReactNode }) {
  const t = await getTranslations('platforms');
  return (
    <ReviewRow
      thumbLabel={t(platform)}
      platform={platform}
      seed={url}
      title={<span className="[overflow-wrap:anywhere]">{title}</span>}
      meta={<span className="[overflow-wrap:anywhere]">{meta}</span>}
      link={<ClipLink url={url} platform={platform} />}
      status={chips ? <div className="flex flex-wrap items-center gap-1.5">{chips}</div> : null}
      actions={actions}
    />
  );
}
