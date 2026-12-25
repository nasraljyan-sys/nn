import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Platform } from '@/lib/campaigns/types';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { httpUrl } from '@/lib/validation/site';
import { LocalText } from '@/components/campaigns/long-text';
import { outside } from '@/components/clips/clip-link';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { Icon } from '@/components/ui/icon';

/**
 * One line of a list that is about a clip and is acted on where it stands (a reading, a flag):
 * whose clip it is, what the line says, how it stands, and what can be done. Beside each other
 * from the desktop width, one under the other below it.
 */
export async function CaseLine({
  href,
  clip,
  children,
  aside,
  actions,
  oneAction = false,
  locale,
}: {
  href: string;
  clip: { platform: Platform; url: string; handle: string; clipper_name: string; campaign_code: string; campaign_title_ar: string; campaign_title_en: string | null };
  /** What the line is about: the reading, the flag. */
  children: ReactNode;
  aside?: ReactNode;
  actions?: ReactNode;
  /** Only one short button stands at the end of every line of this list: its column keeps to that width. */
  oneAction?: boolean;
  locale: Locale;
}) {
  const t = await getTranslations('clips');
  const tl = await getTranslations('clipParts.link');
  const tp = await getTranslations('platforms');
  return (
    <li className={`grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-4 py-3.5 md:gap-x-4 md:max-desk:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] desk:px-5 ${oneAction ? 'desk:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)_minmax(max-content,8rem)]' : 'desk:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)_minmax(auto,19.5rem)]'}`}>
      <ClipThumb label={tp(clip.platform)} platform={clip.platform} seed={clip.url} />
      <div className="flex min-w-0 flex-col items-start">
        <Link href={href} className="text-body inline-block font-semibold underline-offset-4 max-md:-my-2.5 max-md:py-2.5 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline">
          <bdi dir="ltr">@{clip.handle}</bdi>
        </Link>
        <span className="text-label text-muted [overflow-wrap:anywhere]">
          <bdi>{clip.clipper_name}</bdi>
          {' · '}
          <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />{' '}
          <bdi dir="ltr" className="num text-micro whitespace-nowrap">
            {clip.campaign_code}
          </bdi>
        </span>
        {httpUrl.safeParse(clip.url).success ? (
          <a href={clip.url} {...outside} title={clip.url} className="text-label inline-flex min-h-11 items-center gap-1.5 font-semibold text-blue-700 underline-offset-4 hover:underline lg:min-h-7 max-md:-my-1.5">
            <Icon name="external" className="size-4" />
            {t('openOn', { platform: tp(clip.platform) })}
            <span className="sr-only">({tl('newTab')})</span>
          </a>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1.5 max-md:col-start-2">{children}</div>
      {aside ? <div className="flex min-w-0 flex-col items-start gap-1.5 max-desk:col-start-2">{aside}</div> : null}
      {actions ? <div className="flex min-w-0 flex-col items-start gap-1 max-md:col-start-2 max-md:pt-1 md:max-desk:col-start-3 desk:col-start-5">{actions}</div> : null}
    </li>
  );
}
