import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { Stage } from '@/components/ui/stage';
import { StatusChip } from '@/components/ui/status-chip';
import { CardGrid, ClosingCta, InfoCard, PageBody, PageIntro, Section } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('how');

export default async function HowItWorksPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.how');
  const tHome = await getTranslations('site.home');
  const steps = [1, 2, 3, 4] as const;

  return (
    <PageBody>
      <div className="flex flex-col gap-8">
        <PageIntro title={t('title')} lead={t('lead')} />
        <Stage title={t('stageTitle')} titleAs="h2">
          <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
          <ol className="mt-2 grid gap-3 md:grid-cols-2 desk:grid-cols-4">
            {steps.map((n) => (
              <li key={n} className="flex items-center gap-3 rounded-card bg-blue-700 p-4">
                <span aria-hidden="true" className="num flex size-9 shrink-0 items-center justify-center rounded-chip bg-surface font-extrabold text-blue-700">
                  {n}
                </span>
                <span className="text-body font-bold">{t(`s${n}.t`)}</span>
              </li>
            ))}
          </ol>
        </Stage>
      </div>

      <div className="flex flex-col gap-4">
        {steps.map((n) => (
          <section key={n} className="flex flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,28px)] shadow-card">
            <h2 className="t-h2 flex items-center gap-3">
              <span aria-hidden="true" className="num flex size-10 shrink-0 items-center justify-center rounded-chip bg-blue-100 text-[20px] text-blue-700">
                {n}
              </span>
              {t(`s${n}.t`)}
            </h2>
            <dl className="grid gap-4 md:grid-cols-3">
              {(['you', 'us', 'see'] as const).map((who) => (
                <div key={who} className="flex flex-col items-start gap-2 border-t border-line-soft pt-4">
                  <dt>
                    <StatusChip tone={who === 'us' ? 'info' : 'mute'}>{t(who)}</StatusChip>
                  </dt>
                  <dd className="text-body text-muted">{t(`s${n}.${who}`)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <Section title={t('clip.title')}>
        <CardGrid>
          {(['accept', 'edit', 'reject'] as const).map((key) => (
            <InfoCard key={key} title={t(`clip.${key}.t`)} body={t(`clip.${key}.d`)} />
          ))}
        </CardGrid>
      </Section>

      <Section title={t('views.title')}>
        <div className="flex max-w-[75ch] flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,28px)] shadow-card">
          {(['p1', 'p2', 'p3'] as const).map((key) => (
            <p key={key} className="text-body text-muted">
              {t(`views.${key}`)}
            </p>
          ))}
        </div>
      </Section>

      <ClosingCta title={tHome('closing')} />
    </PageBody>
  );
}
