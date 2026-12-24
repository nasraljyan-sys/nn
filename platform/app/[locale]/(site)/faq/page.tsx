import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { buttonClass } from '@/components/ui/button';
import { Stage } from '@/components/ui/stage';
import { FaqList, PageBody, PageIntro, Section } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('faq');

const groups = {
  brand: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
  clipper: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
  general: ['g1', 'g2', 'g3'],
} as const;

export default async function FaqPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.faq');
  const tn = await getTranslations('site.footer');

  return (
    <PageBody>
      <PageIntro title={t('title')} lead={t('lead')} />
      {(Object.keys(groups) as Array<keyof typeof groups>).map((group) => (
        <Section key={group} title={t(`groups.${group}`)}>
          <FaqList items={groups[group].map((key) => ({ q: t(`items.${key}.q`), a: t(`items.${key}.a`) }))} />
        </Section>
      ))}
      <Stage title={t('stageTitle')} titleAs="h2">
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
        <div>
          <Link href="/contact" className={buttonClass('on-stage')}>
            {tn('contact')}
          </Link>
        </div>
      </Stage>
    </PageBody>
  );
}
