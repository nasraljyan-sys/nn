import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { RequestDesk } from '@/components/brand-campaigns/request-desk';
import { BackLink } from '@/components/campaigns/back-link';
import { DraftForm } from '@/components/campaigns/draft-form';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'campaigns' }, ({ t }) => t('brandCampaigns.new.title'));

const steps = ['draft', 'content', 'send'] as const;

/** A new campaign request. What it saves is a draft: the content is added and the request sent from its own page. */
export default async function BrandNewCampaignPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/campaigns/new', 'request_campaign');
  const t = await getTranslations('brandCampaigns.new');

  return (
    <PanelShell context={context} panel="brand" current="campaigns">
      <PageHeader
        title={t('title')}
        action={<BackLink href="/brand/campaigns" label={t('back')} />}
      />
      <ol aria-label={t('stageTitle')} className="grid grid-cols-3 gap-3">
        {steps.map((step, index) => (
          <li key={step} aria-current={index === 0 ? 'step' : undefined} className="flex min-w-0 flex-col">
            <span aria-hidden="true" className={`mb-1.5 h-1 rounded-full ${index === 0 ? 'bg-blue-600' : 'bg-line'}`} />
            <span className={`text-label flex gap-1.5 ${index === 0 ? 'font-bold' : 'font-medium text-muted'}`}>
              <span className="num">{index + 1}</span>
              {t(`steps.${step}`)}
            </span>
            <span className="text-micro text-muted max-md:sr-only">{t(`stepNotes.${step}`)}</span>
          </li>
        ))}
      </ol>
      <RequestDesk>
        <DraftForm mode="create" panel="brand" locale={locale} orgId={brand.org_id} />
      </RequestDesk>
    </PanelShell>
  );
}
