import { getTranslations } from 'next-intl/server';
import { takesContent, type BrandOffer } from '@/lib/campaigns/offers';
import type { CampaignRow, ContentItem, UploadRules } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { ContentList } from '@/components/campaigns/content-list';
import { ContentUploader } from '@/components/campaigns/content-uploader';
import { LinkForm } from '@/components/campaigns/link-form';
import { Card } from '@/components/ui/card';

/** The campaign's files and links, and adding more. Which of them clippers get is the agency's to decide. */
export async function ContentSection({
  campaign,
  content,
  rules,
  offers,
  locale,
}: {
  campaign: CampaignRow;
  content: ContentItem[];
  /** Read only for somebody who may add. */
  rules: UploadRules | null;
  offers: readonly BrandOffer[];
  locale: Locale;
}) {
  const t = await getTranslations('brandCampaigns.page.content');
  const { status } = campaign;
  const adds = offers.includes('add_content');
  const early = status === 'draft' || status === 'in_review';
  return (
    <section id="content" className="scroll-mt-24">
      <Card title={t('title')} lead={t('lead')}>
        {/* Who gets an item is worth saying between approval and the end: before there are no clippers, after they get nothing. */}
        <ContentList items={content} can={{ remove: offers.includes('remove_content'), toggle: false }} showVisibility={!early && takesContent(status)} locale={locale} empty={t('empty')} />
        {adds && status !== 'draft' ? (
          <p className="text-small max-w-[75ch] text-muted">
            {t('noRemoval')}
            {early ? null : <> {t('released')}</>}
          </p>
        ) : null}
        {adds ? (
          <div className="grid min-w-0 gap-8 border-t border-line pt-6 desk:grid-cols-2">
            {rules ? <ContentUploader campaignId={campaign.id} rules={rules} itemsLeft={rules.max_items - content.length} /> : null}
            <LinkForm campaignId={campaign.id} />
          </div>
        ) : null}
        {takesContent(status) ? null : <p className="text-small text-muted">{t('over')}</p>}
      </Card>
    </section>
  );
}
