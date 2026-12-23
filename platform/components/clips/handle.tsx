import { getTranslations } from 'next-intl/server';
import { httpUrl } from '@/lib/validation/site';
import { outside } from './clip-link';

/**
 * An account's name as the platforms write it. It reads left to right, and stays by the side
 * the page reads from. With `profileUrl` it opens the profile on the platform.
 */
export async function Handle({ handle, profileUrl }: { handle: string; profileUrl?: string | null }) {
  const name = (
    <span className="[overflow-wrap:anywhere]">
      <bdi dir="ltr">@{handle}</bdi>
    </span>
  );
  if (!profileUrl || !httpUrl.safeParse(profileUrl).success) return name;
  const t = await getTranslations('clipParts.link');
  return (
    // The padding gives a finger its 44 pixels; the margin takes it back, so the lines around it stay where they are.
    <a href={profileUrl} {...outside} className="-my-3 inline-block max-w-full py-3 font-semibold text-blue-700 underline-offset-4 hover:underline">
      {name}
      <span className="sr-only">({t('newTab')})</span>
    </a>
  );
}
