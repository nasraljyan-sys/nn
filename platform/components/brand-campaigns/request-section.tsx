import { getTranslations } from 'next-intl/server';
import type { CampaignRow } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { DraftForm } from '@/components/campaigns/draft-form';
import { RequestList } from '@/components/campaigns/terms-list';
import { Card } from '@/components/ui/card';

/** What the client asked for: its form while the reader may edit it, otherwise to read. */
export async function RequestSection({ campaign, canEdit, locale }: { campaign: CampaignRow; canEdit: boolean; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.page.request');
  const { id, title_ar, title_en, objective, audience_note, category, platforms, requested_budget } = campaign;
  return (
    <section id="request" className="scroll-mt-24">
      <Card title={t(canEdit ? 'editTitle' : 'title')} lead={canEdit ? t('editLead') : undefined}>
        {canEdit ? (
          // These values and no others travel to the browser.
          <DraftForm mode="edit" panel="brand" locale={locale} campaign={{ id, title_ar, title_en, objective, audience_note, category, platforms, requested_budget }} />
        ) : (
          <RequestList campaign={campaign} locale={locale} />
        )}
      </Card>
    </section>
  );
}
