import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { isProduction } from '@/lib/env';
import { siteFacts } from '@/lib/site';
import { siteMetadata } from '@/lib/site-metadata';
import { Stage } from '@/components/ui/stage';
import { InquiryForm } from '@/components/site/inquiry-form';
import { PageBody, PageIntro } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('contact');

export default async function ContactPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.contact');
  const facts = siteFacts();
  const hasDirect = Boolean(facts.contactEmail || facts.contactPhone);
  return (
    <PageBody>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="grid items-start gap-6 desk:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Stage title={t('stageTitle')} titleAs="h2">
          <p className="text-body max-w-[45ch] text-blue-on">{t('stageLead')}</p>
          {hasDirect || !isProduction ? (
            <div className="mt-3 flex flex-col gap-2">
              <h3 className="text-small font-bold">{t('direct')}</h3>
              {hasDirect ? (
                <dl className="text-body flex flex-col gap-1">
                  {facts.contactEmail ? (
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-blue-on">{t('directEmail')}</dt>
                      <dd>
                        <a href={`mailto:${facts.contactEmail}`} dir="ltr" className="font-semibold underline underline-offset-4">
                          {facts.contactEmail}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {facts.contactPhone ? (
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-blue-on">{t('directPhone')}</dt>
                      <dd>
                        <a href={`tel:${facts.contactPhone.replace(/\s/g, '')}`} className="num font-semibold underline underline-offset-4">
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
        </Stage>
        <div className="rounded-card bg-surface p-[clamp(16px,4vw,32px)] shadow-card">
          <InquiryForm kind="contact" />
        </div>
      </div>
    </PageBody>
  );
}
