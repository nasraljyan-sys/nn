import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { LogoMark, Wordmark } from '@/components/ui/logo';

/**
 * The pictures of the site that are files: the one a shared link carries, and the icons of a phone's
 * home screen. `npm run share-images` photographs them into public/media and app/apple-icon.png, so
 * they are made of the same logo, colours and fonts as everything else.
 */
export default async function SharePage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('market.hero');
  const tm = await getTranslations('meta');
  return (
    <main id="main" className="grid justify-items-start gap-6">
      <div data-picture="share" className="relative grid h-[630px] w-[1200px] content-between overflow-hidden bg-blue-600 p-[72px] text-surface">
        <Wordmark className="h-[132px] w-auto justify-self-start" />
        <div className="grid gap-5">
          <p className="font-display text-[92px] leading-[1.08] font-extrabold">
            {t('spreads')}
            <br />
            {t('yourTalent')} {t('earns')}
          </p>
          <p className="text-[32px] leading-snug text-blue-on">{tm('description')}</p>
        </div>
      </div>
      {[180, 192, 512].map((size) => (
        <div key={size} data-picture={`icon-${size}`} className="grid place-items-center bg-blue-600">
          <LogoMark size={size} />
        </div>
      ))}
    </main>
  );
}
