import { getTranslations } from 'next-intl/server';
import type { CampaignRow, TermsVersion } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { InstructionsView } from '@/components/campaigns/instructions-view';
import { TermsList } from '@/components/campaigns/terms-list';
import { Card } from '@/components/ui/card';

/** The numbers agreed with the client. In review they are the agency's proposal, and the card says so. */
export async function TermsSection({ campaign, locale }: { campaign: CampaignRow; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.page.terms');
  const set = campaign.pricing_model !== null;
  return (
    <section id="terms" className="scroll-mt-24">
      <Card title={t('title')} lead={set && campaign.status === 'in_review' ? t('proposed') : undefined}>
        {set ? <TermsList campaign={campaign} show="brand" rows locale={locale} /> : <p className="text-body text-muted">{t('unset')}</p>}
      </Card>
    </section>
  );
}

/** What clippers read and accept before they join. */
export async function InstructionsSection({ campaign, versions, locale }: { campaign: CampaignRow; versions: TermsVersion[]; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.page.instructions');
  return (
    <section id="instructions" className="scroll-mt-24">
      <Card title={t('title')} lead={t('lead')}>
        {versions.length > 0 ? <InstructionsView versions={versions} current={campaign.current_terms_version} locale={locale} /> : <p className="text-body text-muted">{t('unset')}</p>}
      </Card>
    </section>
  );
}
