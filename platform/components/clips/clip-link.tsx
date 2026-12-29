import { getTranslations } from 'next-intl/server';
import type { Platform } from '@/lib/campaigns/types';
import { httpUrl } from '@/lib/validation/site';
import { Icon } from '@/components/ui/icon';

/** How every address a clipper gave us opens: in a tab of its own that knows nothing of this one. */
export const outside = { target: '_blank', rel: 'noopener noreferrer nofollow' } as const;

/**
 * The way to a clip where it was published, with its address (cut to one line on phones, where
 * a full one takes three; it is read out whole). An address is only ever
 * a link: never a picture, a player or a preview, and never the application's `Link`, which
 * would prefetch it. What is not a plain web address is shown as the text it is.
 */
export async function ClipLink({ url, platform }: { url: string; platform: Platform }) {
  const t = await getTranslations('clips');
  const tl = await getTranslations('clipParts.link');
  const tp = await getTranslations('platforms');
  const address = (
    // Left to right as a whole, so that what is cut away is its end and never its beginning.
    <span dir="ltr" className="text-micro block min-w-0 font-normal text-muted [overflow-wrap:anywhere] max-md:truncate rtl:text-end">
      <bdi dir="ltr">{url}</bdi>
    </span>
  );
  if (!httpUrl.safeParse(url).success) return address;
  return (
    <a href={url} {...outside} className="group inline-flex min-h-11 max-w-full min-w-0 items-start gap-2 self-start py-1.5 text-blue-700">
      <Icon name="external" className="mt-1 size-4 shrink-0" />
      <span className="flex min-w-0 flex-col">
        <span className="text-small font-semibold underline-offset-4 group-hover:underline">{t('openOn', { platform: tp(platform) })}</span>
        {address}
      </span>
      <span className="sr-only">({tl('newTab')})</span>
    </a>
  );
}
