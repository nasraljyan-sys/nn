import { getTranslations } from 'next-intl/server';
import { Actions, PageBody, PageIntro } from '@/components/site/site-shell';
import { TileLink } from '@/components/ui/tile';

/** The address of a campaign nobody can join now: it ended, it is paused, or it never was. A campaign's link is shared, and outlives it. */
export default async function CampaignNotOpen() {
  const t = await getTranslations('market.page');
  return (
    <PageBody>
      <PageIntro title={t('gone.title')} lead={t('gone.lead')}>
        <Actions>
          <TileLink href="/campaigns">{t('all')}</TileLink>
        </Actions>
      </PageIntro>
    </PageBody>
  );
}
