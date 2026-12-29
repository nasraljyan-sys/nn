import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { Brief, Open, Review, Settled } from '@/components/home/process-pieces';
import { StatusChip } from '@/components/ui/status-chip';
import { TileLink } from '@/components/ui/tile';
import { Actions, ClosingCta, PageBody, PageIntro, Section } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

export const generateMetadata = siteMetadata('how');

/** The four steps, each with the screen it ends in. The third one can be tried. */
const steps = [
  { n: 1, Screen: Brief },
  { n: 2, Screen: Open },
  { n: 3, Screen: Review },
  { n: 4, Screen: Settled },
] as const;
const decisions = [
  { key: 'accept', tone: 'ok' },
  { key: 'edit', tone: 'info' },
  { key: 'reject', tone: 'no' },
] as const;

export default async function HowItWorksPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.how');
  const tNav = await getTranslations('site.nav');

  return (
    <ClientTexts area="home">
      <PageBody>
        <PageIntro badge={t('badge')} title={t('stageTitle')} lead={`${t('lead')} ${t('stageLead')}`}>
          <Actions>
            <TileLink href="/join/advertiser">{tNav('requestCampaign')}</TileLink>
            <TileLink href="/campaigns" v="outline">{t('explore')}</TileLink>
          </Actions>
        </PageIntro>

        <ol className="flex flex-col gap-14 md:gap-24">
          {steps.map(({ n, Screen }) => (
            <li key={n} className="grid items-center gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] lg:gap-16">
              <div className="flex min-w-0 flex-col gap-5 lg:order-2">
                <h2 className="flex items-center gap-3.5 font-display text-[clamp(26px,3vw,40px)] leading-[1.18] font-bold">
                  <span aria-hidden="true" className="fig grid h-9 w-12 shrink-0 place-items-center rounded-control bg-ink text-[17px] text-surface">
                    {String(n).padStart(2, '0')}
                  </span>
                  {t(`s${n}.t`)}
                </h2>
                <dl className="divide-y divide-line border-y border-line">
                  {(['you', 'us', 'see'] as const).map((who) => (
                    <div key={who} className="grid gap-1 py-4 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-4">
                      <dt className="text-[15px] leading-[1.7] font-semibold">{t(who)}</dt>
                      <dd className="text-[15px] leading-[1.7] text-pretty text-muted">{t(`s${n}.${who}`)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="grid min-h-[430px] min-w-0 lg:order-1">
                <Screen />
              </div>
            </li>
          ))}
        </ol>

        <Section title={t('clip.title')}>
          <ul className="grid gap-3 md:grid-cols-3 md:gap-5">
            {decisions.map(({ key, tone }) => (
              <li key={key} className="flex flex-col items-start gap-3 rounded-card p-5 ring-1 ring-line ring-inset md:p-6">
                <h3>
                  <StatusChip tone={tone}>{t(`clip.${key}.t`)}</StatusChip>
                </h3>
                <p className="text-[15px] leading-[1.75] text-pretty text-muted md:text-[16px]">{t(`clip.${key}.d`)}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title={t('views.title')} split>
          <div className="flex max-w-[68ch] flex-col gap-5 text-[16px] leading-[1.9] text-pretty text-muted md:text-[18px]">
            {(['p1', 'p2', 'p3'] as const).map((key) => (
              <p key={key}>{t(`views.${key}`)}</p>
            ))}
          </div>
        </Section>

        <ClosingCta title={t('closing')} />
      </PageBody>
    </ClientTexts>
  );
}
