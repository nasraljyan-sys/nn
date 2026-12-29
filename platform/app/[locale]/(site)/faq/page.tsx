import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { TileLink } from '@/components/ui/tile';
import { BluePanel, FaqList, PageBody, PageIntro, Section } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('faq');

const groups = {
  brand: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
  clipper: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
  general: ['g1', 'g2', 'g3'],
} as const;
type Group = keyof typeof groups;
const order = Object.keys(groups) as Group[];

export default async function FaqPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.faq');
  const tn = await getTranslations('site.footer');

  return (
    <PageBody>
      <PageIntro badge={t('badge')} title={t('title')} lead={t('lead')}>
        <nav aria-label={t('groupsLabel')} className="mt-1 flex flex-wrap gap-2">
          {order.map((group) => (
            <a key={group} href={`#${group}`} className="inline-flex min-h-11 items-center rounded-control px-4 text-[15px] font-semibold ring-1 ring-line transition-shadow ring-inset hover:ring-blue-300">
              {t(`groups.${group}`)}
            </a>
          ))}
        </nav>
      </PageIntro>
      {order.map((group) => (
        <Section key={group} id={group} title={t(`groups.${group}`)} split>
          <FaqList items={groups[group].map((key) => ({ q: t(`items.${key}.q`), a: t(`items.${key}.a`) }))} />
        </Section>
      ))}
      <BluePanel className="items-start md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-[clamp(26px,3vw,40px)] leading-[1.18] font-bold">{t('stageTitle')}</h2>
          <p className="text-[16px] text-blue-on">{t('stageLead')}</p>
        </div>
        <TileLink v="dark" href="/contact">
          {tn('contact')}
        </TileLink>
      </BluePanel>
    </PageBody>
  );
}
