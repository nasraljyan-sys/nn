'use client';

import { EXAMPLE, useApp } from './app';
import { DemoTag } from './kit';
import { PhoneShot } from './about-phone';
import { Eyebrow } from '@/components/ui/eyebrow';
import { phoneWide, Section, TextLink, TileLink } from './base';

/** Who we are: the screen a client sees, the claim with three facts under it, and the plain account of how we work. */
export function About() {
  const { t, section } = useApp();
  const facts: [string, string][] = [
    [t('about.n3Platforms'), t('about.tiktokReelsShorts')],
    [t('about.humanReview'), t('about.everyClipHanded')],
    [t('about.twoPeoplePerPayout'), t('about.onePreparesAmountAnotherApproves')],
  ];
  return (
    <Section id="about">
      {(h) => (
        <div className="shell grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-3 lg:grid-rows-[auto_1fr] xl:gap-x-14">
          <div data-reveal className="grid content-start justify-items-start gap-4 lg:col-start-2 lg:row-start-1">
            <Eyebrow>{t('about.aboutUs')}</Eyebrow>
            <h2 id={h} className="h-sec">{t('about.saudiAgencyOneTeamFirst')}</h2>
          </div>

          <div data-reveal className="grid content-start justify-items-start gap-6 lg:col-start-3 lg:row-start-1">
            <p className="lead">{t('about.laqtaAgencyShortClipCampaigns')}</p>
            <p className="lead">{t('about.workQuestionEveryAdvertiserHas')}<TextLink href={EXAMPLE}>{t('about.eachCountShownSourceTime')}</TextLink>{t('about.text')}</p>
            <p className="lead">{t('about.notOpenMarketplaceWriteTerms')}</p>
            <TileLink v="outline" href={section('booking')} className={phoneWide}>{t('about.talkUs')}</TileLink>
          </div>

          <figure data-reveal className="grid grid-cols-1 content-start gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:content-end lg:pt-24">
            <div className="relative isolate aspect-[393/500] overflow-hidden rounded-stage bg-blue-600 max-lg:aspect-[393/440] sm:max-lg:aspect-[16/11]">
              <svg viewBox="0 0 393 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 -z-10 size-full text-blue-700"><path d="M-60 460 270 -2M150 540 480 78" stroke="currentColor" strokeWidth="58" strokeLinecap="round" opacity=".55" /></svg>
              <PhoneShot screen="overview" alt={t('about.advertiserDashboardPhoneBudgetSpent')} className="absolute inset-x-0 top-9 mx-auto w-[72%] max-w-[300px]" />
            </div>
            <figcaption className="grid justify-items-start gap-1">
              <span className="text-[16px] font-medium text-ink">{t('about.whatAdvertiserSeesTheirPhone')}</span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted"><TextLink href={EXAMPLE} className="inline-flex min-h-7 items-center">{t('about.openDashboard')}</TextLink><DemoTag /></span>
            </figcaption>
          </figure>

          <dl data-reveal className="grid grid-cols-2 content-end gap-x-6 gap-y-7 border-t border-line pt-7 lg:col-start-2 lg:row-start-2 lg:self-end">
            {facts.map(([a, b], i) => (
              <div key={a} className={i === 2 ? 'col-span-2' : ''}>
                <dt className="h-item">{a}</dt>
                <dd className="mt-1 text-[15px] leading-6 text-muted">{b}</dd>
              </div>
            ))}
          </dl>

          <img data-reveal src="/media/w-studio.jpg" alt={t('about.podcastStudioTwoChairsMicrophones')} width={1280} height={720} loading="lazy" decoding="async" className="aspect-[393/250] w-full self-end rounded-stage bg-line-soft object-cover lg:col-start-3 lg:row-start-2" />
        </div>
      )}
    </Section>
  );
}
