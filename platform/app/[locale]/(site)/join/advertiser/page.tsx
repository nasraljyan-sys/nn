import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { budgetRanges } from '@/lib/validation/site';
import { TextLink } from '@/components/ui/tile';
import { InquiryForm } from '@/components/site/inquiry-form';
import { BluePanel, FormLayout, PageBody, PageIntro, PanelSteps } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('joinBrand');

/** `?budget=` comes from the homepage's calculator: the range the visitor worked out there is already chosen here. */
export default async function RequestCampaignPage(props: PageProps & { searchParams: Promise<{ budget?: string | string[] }> }) {
  await pageStart(props);
  const t = await getTranslations('site.joinBrand');
  const { budget } = await props.searchParams;
  return (
    <PageBody>
      <PageIntro badge={t('badge')} title={t('title')} lead={t('lead')} />
      <FormLayout
        side={
          <BluePanel>
            <h2 className="font-display text-[clamp(26px,2.8vw,38px)] leading-[1.18] font-bold text-balance">{t('stageTitle')}</h2>
            <p className="max-w-[45ch] text-[16px] leading-[1.75] text-blue-on">{t('stageLead')}</p>
            <h3 className="text-small mt-3 font-bold">{t('nextTitle')}</h3>
            <PanelSteps items={(['n1', 'n2', 'n3'] as const).map((key) => t(key))} />
            <TextLink href="/#booking" className="inline-flex min-h-11 items-center self-start text-surface!">
              {t('callLink')}
            </TextLink>
          </BluePanel>
        }
      >
        <InquiryForm kind="campaign" budget={budgetRanges.find((range) => range === budget)} />
        <p className="text-small border-t border-line-soft pt-5 text-muted">
          {t('haveAccount')} <TextLink href="/login">{t('signIn')}</TextLink>
        </p>
      </FormLayout>
    </PageBody>
  );
}
