import { getTranslations } from 'next-intl/server';
import { formatAmount, formatCount } from '@/lib/money';
import type { Platform } from '@/lib/campaigns/types';
import { Card } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { Eyebrow } from '@/components/ui/eyebrow';
import { Facts } from '@/components/ui/facts';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { Rail } from '@/components/ui/rail';
import { TextLink, TileButton } from '@/components/ui/tile';

const platforms: Platform[] = ['tiktok', 'instagram', 'youtube', 'snapchat', 'x'];

/** The pieces screens are composed of since the redesign: figures in a row, the sideways rail, clip tiles, and the public site's buttons. */
export async function LayoutGallery() {
  const t = await getTranslations('gallery');
  const tc = await getTranslations('common');
  const tp = await getTranslations('platforms');
  const facts = [
    { label: t('statViews'), value: <span className="num">{formatCount(1_284_000)}</span>, note: t('statNote') },
    {
      label: t('statLabel'),
      value: (
        <>
          <span className="num">{formatAmount(124_050)}</span> <span className="text-label font-medium">{tc('currency')}</span>
        </>
      ),
    },
    { label: t('colStatus'), value: t('tab3') },
  ];

  return (
    <>
      <Card title={t('facts')} lead={t('factsLead')}>
        <Facts items={facts} />
        <div className="rounded-stage bg-ink p-5 text-surface">
          <Facts tone="ink" items={facts} />
        </div>
      </Card>

      <Card>
        <Rail
          label={t('rail')}
          previousLabel={t('railBack')}
          nextLabel={t('railNext')}
          title={
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="t-h3">{t('rail')}</h2>
              <DemoChip />
            </div>
          }
        >
          {Array.from({ length: 12 }, (_, index) => (
            <li key={index} className="flex w-44 items-center gap-3 rounded-card border border-line p-3">
              <ClipThumb label={t('thumbLabel')} size="lg" seed={`clip-${index}`} platform={platforms[index % platforms.length]} />
              <TextLink href="#main" className="num">
                {index + 1}
              </TextLink>
            </li>
          ))}
        </Rail>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('siteButtons')} lead={t('siteButtonsLead')}>
          <div className="flex flex-wrap items-center gap-3">
            <Eyebrow>{t('cardTitle')}</Eyebrow>
            <TileButton>{t('primary')}</TileButton>
            <TileButton v="outline">{t('secondary')}</TileButton>
            <TileButton s="md">{t('primary')}</TileButton>
            <TextLink href="#main">{t('text')}</TextLink>
          </div>
          <div className="rounded-stage bg-blue-600 p-5">
            <TileButton v="dark">{t('primary')}</TileButton>
          </div>
        </Card>
        <Card title={t('platforms')}>
          <ul className="flex flex-wrap gap-x-5 gap-y-3">
            {platforms.map((platform) => (
              <li key={platform} className="inline-flex items-center gap-2">
                <PlatformIcon platform={platform} size={18} />
                {tp(platform)}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
