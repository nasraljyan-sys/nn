import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { Stage } from '@/components/ui/stage';
import { textLinkClass } from '@/components/auth/auth-shell';
import { InquiryForm } from '@/components/site/inquiry-form';
import { PageBody, PageIntro } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('joinBrand');

export default async function RequestCampaignPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.joinBrand');
  return (
    <PageBody>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="grid items-start gap-6 desk:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Stage title={t('stageTitle')} titleAs="h2">
          <p className="text-body max-w-[45ch] text-blue-on">{t('stageLead')}</p>
          <h3 className="text-small mt-3 font-bold">{t('nextTitle')}</h3>
          <ol className="flex flex-col gap-2">
            {(['n1', 'n2', 'n3'] as const).map((key, index) => (
              <li key={key} className="text-body flex items-start gap-3">
                <span aria-hidden="true" className="num flex size-7 shrink-0 items-center justify-center rounded-chip bg-surface text-[15px] font-extrabold text-blue-700">
                  {index + 1}
                </span>
                {t(key)}
              </li>
            ))}
          </ol>
        </Stage>
        <div className="flex flex-col gap-5 rounded-card bg-surface p-[clamp(16px,4vw,32px)] shadow-card">
          <InquiryForm kind="campaign" />
          <p className="text-small border-t border-line-soft pt-4 text-muted">
            {t('haveAccount')}{' '}
            <Link href="/login" className={textLinkClass}>
              {t('signIn')}
            </Link>
          </p>
        </div>
      </div>
    </PageBody>
  );
}
