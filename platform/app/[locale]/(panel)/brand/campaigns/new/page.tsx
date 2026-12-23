import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { BackLink } from '@/components/campaigns/back-link';
import { DraftForm } from '@/components/campaigns/draft-form';
import { LocalText } from '@/components/campaigns/long-text';
import { Card } from '@/components/ui/card';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'campaigns' }, ({ t }) => t('brandCampaigns.new.title'));

/** A new campaign request. What it saves is a draft: the content is added and the request sent from its own page. */
export default async function BrandNewCampaignPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/campaigns/new', 'request_campaign');
  const t = await getTranslations('brandCampaigns.new');

  return (
    <PanelShell context={context} panel="brand" current="campaigns">
      <PageHeader
        eyebrow={<LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />}
        title={t('title')}
        action={<BackLink href="/brand/campaigns" label={t('back')} />}
      />
      <Stage compact titleAs="h2" title={t('stageTitle')}>
        <ol className="text-body flex max-w-[65ch] list-decimal flex-col gap-1 ps-5 text-blue-on">
          <li>{t('steps.draft')}</li>
          <li>{t('steps.content')}</li>
          <li>{t('steps.send')}</li>
        </ol>
      </Stage>
      <Card title={t('cardTitle')}>
        <DraftForm mode="create" panel="brand" locale={locale} orgId={brand.org_id} />
        <div className="border-t border-line-soft pt-4">
          <p className="text-small max-w-[75ch] text-muted">{t('after')}</p>
        </div>
      </Card>
    </PanelShell>
  );
}
