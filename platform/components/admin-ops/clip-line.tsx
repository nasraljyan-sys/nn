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
import { rowActClass } from './row-act';

/**
 * One clip on the agency's working lists, in one dense line: whose it is, its campaign, its
 * state, how long it has waited, and what opens. The whole line opens `href`; the address of
 * the clip itself stays a link of its own. On phones it is two lines and the state below.
 */
export async function ClipLine({
  href,
  act,
  clip,
  chips,
  waited,
  locale,
}: {
  href: string;
  act: string;
  clip: { platform: Platform; url: string; handle: string; clipper_name: string; campaign_code: string; campaign_title_ar: string; campaign_title_en: string | null };
  chips?: ReactNode;
  waited?: ReactNode;
  locale: Locale;
}) {
  const t = await getTranslations('clips');
  const tl = await getTranslations('clipParts.link');
  const tp = await getTranslations('platforms');
  return (
    <li className="group/row relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 transition-colors duration-100 hover:bg-paper md:gap-x-4 md:max-desk:grid-cols-[auto_minmax(0,1fr)_minmax(0,auto)_auto_auto_auto] desk:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_7.5rem_auto_auto]">
      <span className="flex max-md:row-span-2 max-md:self-start max-md:pt-0.5">
        <ClipThumb size="sm" label={tp(clip.platform)} platform={clip.platform} seed={clip.url} />
      </span>
      <div className="flex min-w-0 flex-col">
        <Link href={href} className="text-body leading-snug font-semibold [overflow-wrap:anywhere] after:absolute after:inset-0">
          <span className="sr-only">{act} </span>
          <bdi dir="ltr">@{clip.handle}</bdi>
        </Link>
        <span className="text-label text-muted [overflow-wrap:anywhere]">
          <bdi>{clip.clipper_name}</bdi>
          <span className="desk:hidden">
            {' · '}
            <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
          </span>
        </span>
      </div>
      <div className="text-small flex min-w-0 flex-col max-desk:hidden">
        <span className="truncate">
          <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
        </span>
        <bdi dir="ltr" className="num text-micro w-fit text-muted">
          {clip.campaign_code}
        </bdi>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 max-md:col-start-2 max-md:row-start-2 max-md:pt-1 md:max-desk:justify-end">{chips}</div>
      <div className="text-label text-muted max-md:col-start-3 max-md:row-start-1 max-md:self-start max-md:pt-1">{waited}</div>
      {httpUrl.safeParse(clip.url).success ? (
        <a
          href={clip.url}
          {...outside}
          title={clip.url}
          className="relative z-10 inline-flex size-9 items-center justify-center rounded-[8px] text-muted transition-colors duration-100 hover:bg-line-soft hover:text-blue-700 max-md:col-start-3 max-md:row-start-2 max-md:-me-3 max-md:-mb-2 max-md:size-11 max-md:justify-self-end"
        >
          <Icon name="external" className="size-[18px]" />
          <span className="sr-only">
            {t('openOn', { platform: tp(clip.platform) })} ({tl('newTab')})
          </span>
        </a>
      ) : (
        <span />
      )}
      <span aria-hidden="true" className={`${rowActClass} min-w-20 max-md:hidden`}>
        {act}
      </span>
    </li>
  );
}
