import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { isProduction } from '@/lib/env';
import { siteFacts } from '@/lib/site';
import { siteMetadata } from '@/lib/site-metadata';
import { InquiryForm } from '@/components/site/inquiry-form';
import { TextLink } from '@/components/ui/tile';
import { BluePanel, FormLayout, PageBody, PageIntro } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('contact');

export default async function ContactPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.contact');
  const facts = siteFacts();
  const hasDirect = Boolean(facts.contactEmail || facts.contactPhone);
  return (
    <PageBody>
      <PageIntro badge={t('badge')} title={t('title')} lead={t('lead')} />
      <FormLayout
        side={
          <BluePanel>
            <h2 className="font-display text-[clamp(26px,2.8vw,38px)] leading-[1.18] font-bold text-balance">{t('stageTitle')}</h2>
            <p className="max-w-[45ch] text-[16px] leading-[1.75] text-blue-on">{t('stageLead')}</p>
            <TextLink href="/join/advertiser" className="inline-flex min-h-11 items-center self-start text-surface!">
              {t('campaignLink')}
            </TextLink>
            {hasDirect || !isProduction ? (
              <div className="flex flex-col gap-2 border-t border-surface/20 pt-5">
                <h3 className="text-small font-bold">{t('direct')}</h3>
                {hasDirect ? (
                  <dl className="text-body flex flex-col gap-1">
                    {facts.contactEmail ? (
                      <div className="flex flex-wrap items-center gap-x-2">
                        <dt className="text-blue-on">{t('directEmail')}</dt>
                        <dd>
                          <a href={`mailto:${facts.contactEmail}`} dir="ltr" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                            {facts.contactEmail}
                          </a>
                        </dd>
                      </div>
                    ) : null}
                    {facts.contactPhone ? (
                      <div className="flex flex-wrap items-center gap-x-2">
                        <dt className="text-blue-on">{t('directPhone')}</dt>
                        <dd>
                          <a href={`tel:${facts.contactPhone.replace(/\s/g, '')}`} className="num inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                            {facts.contactPhone}
                          </a>
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                ) : (
                  <p className="text-small text-blue-on">{t('directMissing')}</p>
                )}
              </div>
            ) : null}
          </BluePanel>
        }
      >
        <InquiryForm kind="contact" />
      </FormLayout>
    </PageBody>
  );
}
