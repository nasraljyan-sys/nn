import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { demoCampaign } from '@/lib/demo';
import { formatAmount } from '@/lib/money';
import { siteMetadata } from '@/lib/site-metadata';
import { BudgetBar } from '@/components/ui/budget-bar';
import { DemoChip } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';
import { Stage } from '@/components/ui/stage';
import { CardGrid, ClosingCta, InfoCard, PageBody, PageIntro, Section } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('advertisers');

export default async function AdvertisersPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.advertisers');
  const tHome = await getTranslations('site.home');
  const tc = await getTranslations('common');
  const d = demoCampaign;

  return (
    <PageBody>
      <div className="flex flex-col gap-8">
        <PageIntro title={t('title')} lead={t('lead')} />
        <Stage title={t('stageTitle')} titleAs="h2" eyebrow={<DemoChip />}>
          <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="num t-stat-xl">{formatAmount(d.spent)}</span>
            <span className="text-body text-blue-on">{tc('of')}</span>
            <span className="num t-stat">{formatAmount(d.budget)}</span>
            <span className="text-body text-blue-on">{tc('currency')}</span>
            <span className="text-small basis-full text-blue-on">{t('stageFigure')}</span>
          </p>
          <BudgetBar
            tone="on-stage"
            spent={d.spent}
            reserved={d.reserved}
            total={d.budget}
            currency={tc('currency')}
            labels={{ spent: tc('budget.spent'), reserved: tc('budget.reserved'), remaining: tc('budget.remaining') }}
          />
        </Stage>
      </div>

      <Section title={t('who.title')}>
        <CardGrid>
          {(['w1', 'w2', 'w3'] as const).map((key) => (
            <InfoCard key={key} title={t(`who.${key}.t`)} body={t(`who.${key}.d`)} />
          ))}
        </CardGrid>
      </Section>

      <Section title={t('getTitle')}>
        <CardGrid>
          {([1, 2, 3] as const).map((n) => (
            <InfoCard key={n} title={tHome(`take.b${n}.t`)} body={tHome(`take.b${n}.d`)} />
          ))}
        </CardGrid>
      </Section>

      <Section title={t('dash.title')}>
        <ul className="grid gap-x-8 gap-y-3 rounded-card bg-surface p-[clamp(16px,3vw,28px)] shadow-card md:grid-cols-2">
          {(['d1', 'd2', 'd3', 'd4', 'd5'] as const).map((key) => (
            <li key={key} className="text-body flex items-start gap-3 text-muted">
              <span className="mt-1 text-blue-700">
                <Icon name="check" />
              </span>
              {t(`dash.${key}`)}
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        {(['pricing', 'manage'] as const).map((key) => (
          <section key={key} className="flex flex-col gap-3 rounded-card bg-surface p-[clamp(16px,3vw,28px)] shadow-card">
            <h2 className="t-h2">{t(`${key}.title`)}</h2>
            <p className="text-body text-muted">{t(`${key}.body`)}</p>
          </section>
        ))}
      </div>

      <ClosingCta title={t('closing')} />
    </PageBody>
  );
}
