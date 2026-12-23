import type { ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/routing';
import type { ListedClip } from '@/lib/rewards/narrow';
import { ClipRow } from '@/components/clips/clip-row';
import { Handle } from '@/components/clips/handle';
import { LocalText } from '@/components/campaigns/long-text';

/** One line of the lists of readings, flags and holds: whose clip it is and for which campaign, then what the list is about. */
export function ListedClipRow({ clip, chips, actions, locale }: { clip: ListedClip; chips: ReactNode; actions?: ReactNode; locale: Locale }) {
  return (
    <ClipRow
      platform={clip.platform}
      url={clip.url}
      title={
        <>
          <bdi>{clip.clipper_name}</bdi> · <Handle handle={clip.handle} />
        </>
      }
      meta={
        <>
          <bdi dir="ltr" className="num">
            {clip.campaign_code}
          </bdi>{' '}
          <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
        </>
      }
      chips={chips}
      actions={actions}
    />
  );
}
