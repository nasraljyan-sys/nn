import { getTranslations } from 'next-intl/server';
import { takesContent, type AgencyOffer } from '@/lib/campaigns/offers';
import type { CampaignRow, ContentItem, UploadRules } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { ContentList } from '@/components/campaigns/content-list';
import { ContentUploader } from '@/components/campaigns/content-uploader';
import { LinkForm } from '@/components/campaigns/link-form';
import { Card } from '@/components/ui/card';

/** The campaign's files and links: what is there, who sees it, and adding more. */
export async function ContentSection({
  campaign,
  content,
  rules,
  offers,
  locale,
}: {
  campaign: CampaignRow;
  content: ContentItem[];
  rules: UploadRules | null;
  offers: readonly AgencyOffer[];
  locale: Locale;
}) {
  const t = await getTranslations('adminCampaigns.page.content');
  return (
    <section id="content" className="scroll-mt-24">
      <Card title={t('title')} lead={t('lead')}>
        <ContentList items={content} can={{ remove: offers.includes('remove_content'), toggle: offers.includes('toggle_content') }} showVisibility locale={locale} empty={t('empty')} />
        {offers.includes('add_content') ? (
          <div className="grid min-w-0 gap-8 border-t border-line pt-6 desk:grid-cols-2">
            {rules ? <ContentUploader campaignId={campaign.id} rules={rules} itemsLeft={rules.max_items - content.length} /> : null}
            <LinkForm campaignId={campaign.id} />
          </div>
        ) : null}
        {takesContent(campaign.status) ? null : <p className="text-small text-muted">{t('over')}</p>}
      </Card>
    </section>
  );
}
