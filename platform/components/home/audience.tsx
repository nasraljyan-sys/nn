'use client';

import { useApp } from './app';
import { Head, Rail, Section } from './base';

/** Who a clip campaign suits: six kinds of long content, each with a picture of it. */
export function Audience() {
  const { t } = useApp();
  const kinds: { img: string; alt: string; title: string; text: string }[] = [
    { img: 'wide', alt: t('audience.hostGuestPodcastStudio'), title: t('audience.podcastsShows'), text: t('audience.strongestMomentsEpisodeReachPeople') },
    { img: 'w-studio', alt: t('audience.creatorTalkingGuestFrontCamera'), title: t('audience.publicFiguresCreators'), text: t('audience.streamsInterviewsPostedClipsMany') },
    { img: 'w-burger', alt: t('audience.burgerWoodenPlateFriesDrink'), title: t('audience.restaurantsCafS'), text: t('audience.newBranchNewDishShown') },
    { img: 'w-football', alt: t('audience.ballAirNearGoalFloodlit'), title: t('audience.sportEvents'), text: t('audience.goalFunnyMomentTrophyLifted') },
    { img: 'w-desert', alt: t('audience.offRoadCarDunesSunset'), title: t('audience.travelTrips'), text: t('audience.placeRoadScenesMakePeople') },
    { img: 'w-phone', alt: t('audience.phoneLitStandShowingChart'), title: t('audience.techApps'), text: t('audience.oneFeaturePerClipTried') },
  ];
  return (
    <Section id="audience">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('audience.who')} title={t('audience.anyoneSomethingWorthWatching')} sub={<span className="block text-balance">{t('audience.allTakesLongRecordingHold')}</span>} />
          <Rail className="mt-10 lg:mt-14" grid="lg:grid-cols-3 lg:gap-x-6 lg:gap-y-6" label={t('audience.kindsContent')} items={kinds.map((x, i) => (
            <article key={x.title} data-reveal className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface">
              <div className="grid flex-1 content-start px-5 pt-5 pb-6 md:px-6 md:pt-6">
                <span aria-hidden="true" dir="ltr" className="justify-self-start text-[15px] leading-6 text-muted tabular-nums">(0{i + 1})</span>
                <h3 className="h-item mt-1">{x.title}</h3>
                <p className="mt-2 text-[15px] leading-[1.75] text-muted text-pretty">{x.text}</p>
              </div>
              <img src={`/media/${x.img}.jpg`} alt={x.alt} width={1280} height={720} loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
            </article>
          ))} />
        </div>
      )}
    </Section>
  );
}
