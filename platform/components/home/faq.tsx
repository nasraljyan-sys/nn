'use client';

import { EXAMPLE, useApp, useMedia } from './app';
import { Icon } from './icons';
import { Head, Section, TextLink, TileLink } from './base';
import { ScrollTrigger } from './motion';

/** The advertisers' questions, answered from the platform's own texts and rules. Open on wide screens, folding on phones. */
export function Faq() {
  const { t, section } = useApp();
  const open = useMedia('(min-width: 48rem)');
  const items: { q: string; a: string; link: string; to: string }[] = [
    { q: t('faq.whatClipCampaign'), a: t('faq.handUsLongContentApproved'), link: t('faq.seeHowWorks'), to: section('process') },
    { q: t('faq.whatDoesCampaignCost'), a: t('faq.thereNoFixedPriceList'), link: t('faq.workOutRoughBudget'), to: section('pricing') },
    { q: t('faq.howViewsCounted'), a: t('faq.countViewsTeamApprovesOnce'), link: t('faq.seeFullCampaign'), to: EXAMPLE },
    { q: t('faq.whereDoNumbersComeWhat'), a: t('faq.straightPlatformWhenPossibleOtherwise'), link: t('faq.lookDashboards'), to: section('dashboards') },
    { q: t('faq.whoReviewsClipsCanI'), a: t('faq.laqtaTeamReviewsThemIf'), link: t('faq.howProtectBrand'), to: section('safety') },
    { q: t('faq.canRewardsGoOverMy'), a: t('faq.noWhatCountedNeverExceeds'), link: t('faq.seeExampleBudgets'), to: section('pricing') },
    { q: t('faq.whatHappensIfBudgetNot'), a: t('faq.campaignSettledWhenClosesWhat'), link: t('faq.seeWhatReport'), to: section('results') },
    { q: t('faq.whichPlatformsDoWork'), a: t('faq.tiktokReelsShortsEachCampaigns'), link: t('faq.seeWhatGet'), to: section('features') },
    { q: t('faq.doRunWholeCampaignMe'), a: t('faq.yesCampaignManagerCreatesFollows'), link: t('faq.aboutUs'), to: section('about') },
    { q: t('faq.whatDoINeedStart'), a: t('faq.longContentHoldRightsEpisode'), link: t('faq.startCampaign'), to: '/join/advertiser' },
  ];
  const body = (x: (typeof items)[number]) => (
    <>
      <p className="max-w-[68ch] text-[15px] leading-[1.85] text-muted text-pretty">{x.a}</p>
      <TextLink href={x.to} className="mt-2.5 inline-flex min-h-8 items-center text-[15px]">{x.link}</TextLink>
    </>
  );
  return (
    <Section id="faq">
      {(h) => (
        <div className="shell grid gap-9 md:gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="lg:sticky lg:top-[calc(var(--bar)+120px)] lg:self-start">
            <Head id={h} className="lg:mx-0 lg:justify-items-start lg:text-start" badge={t('faq.commonQuestions')} title={t('faq.questionsAdvertisersAsk')} sub={t('faq.shortAnswersPricingReviewNumbers')} action={
              <div className="grid justify-items-center gap-3 lg:justify-items-start">
                <TileLink v="outline" href="/faq">{t('faq.allQuestions')}</TileLink>
                <p className="flex flex-wrap items-center gap-x-1.5 text-[15px] text-muted">{t('faq.didNotFindAnswer')}<TextLink href="/contact" className="inline-flex min-h-11 items-center">{t('faq.contactUs')}</TextLink></p>
              </div>
            } />
          </div>
          {open ? (
            <ul className="divide-y divide-line">
              {items.map((x) => <li key={x.q} data-reveal className="py-8 first:pt-0 last:pb-0"><h3 className="h-item mb-3">{x.q}</h3>{body(x)}</li>)}
            </ul>
          ) : (
            <ul className="border-y border-line">
              {items.map((x, i) => (
                <li key={x.q} className="border-line not-first:border-t">
                  <details open={i === 0} onToggle={() => ScrollTrigger.refresh()} className="group">
                    <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3.5 [&::-webkit-details-marker]:hidden">
                      <h3 className="font-display text-[19px] leading-[1.35] font-bold">{x.q}</h3>
                      <Icon name="plus" size={20} strokeWidth={2} className="text-blue-600 transition-transform duration-200 group-open:rotate-45" />
                    </summary>
                    <div className="pb-5">{body(x)}</div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Section>
  );
}
