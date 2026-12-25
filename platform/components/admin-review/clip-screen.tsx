import { getTranslations } from 'next-intl/server';
import type { Platform } from '@/lib/campaigns/types';
import { httpUrl } from '@/lib/validation/site';
import { outside } from '@/components/clips/clip-link';
import { KeyHint } from '@/components/clips/key-hint';
import { buttonClass } from '@/components/ui/button';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { Icon } from '@/components/ui/icon';

/**
 * Where the clip would play if it could play here: its tile, and the way to it where it was
 * published. Nothing of the clip is fetched or framed (see `ClipLink`); what is not a plain web
 * address is shown as the text it is.
 */
export async function ClipScreen({ url, platform }: { url: string; platform: Platform }) {
  const t = await getTranslations('clips');
  const tl = await getTranslations('clipParts.link');
  const tp = await getTranslations('platforms');
  const web = httpUrl.safeParse(url).success;
  return (
    <div className="flex min-w-0 flex-row items-center gap-4 rounded-t-card bg-ink p-4 text-surface lg:flex-col lg:gap-5 lg:rounded-none lg:px-5 lg:py-8">
      <span className="flex rounded-[8px] ring-1 ring-surface/25 max-lg:hidden">
        <ClipThumb size="xl" label={tp(platform)} platform={platform} seed={url} />
      </span>
      <span className="flex rounded-[8px] ring-1 ring-surface/25 lg:hidden">
        <ClipThumb size="lg" label={tp(platform)} platform={platform} seed={url} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2 lg:w-full lg:items-center">
        {web ? (
          <a href={url} {...outside} aria-keyshortcuts="O" className={buttonClass('on-stage')}>
            {t('openOn', { platform: tp(platform) })}
            <Icon name="external" className="size-[18px]" />
            <KeyHint letter="O" />
            <span className="sr-only">({tl('newTab')})</span>
          </a>
        ) : null}
        <span className="text-micro max-w-full text-blue-on [overflow-wrap:anywhere] lg:text-center">
          <bdi dir="ltr">{url}</bdi>
        </span>
      </div>
    </div>
  );
}
