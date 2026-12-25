import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCan } from '@/lib/auth/permissions';
import { brandCampaign, campaignContent, campaignFunding, campaignName, campaignTimeline, campaignVersions, timelineLatest, uploadRules } from '@/lib/campaigns/data';
import { brandClips, clipCounts, reasonCodes } from '@/lib/clips/data';
import { campaignReport } from '@/lib/finance/data';
import { formatCount } from '@/lib/money';
import { brandOffers } from '@/lib/campaigns/offers';
import { brandPerformance, clipFigures } from '@/lib/results/data';
import { Link } from '@/lib/i18n/navigation';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid, pageParam } from '@/lib/validation/campaigns';
import { ActionsSection } from '@/components/brand-campaigns/actions-section';
import { InstructionsSection, TermsSection } from '@/components/brand-campaigns/agreement-sections';
import { CampaignHead } from '@/components/brand-campaigns/campaign-head';
import { ContentSection } from '@/components/brand-campaigns/content-section';
import { FundingBlock } from '@/components/brand-campaigns/funding-block';
import { nextStepOf } from '@/components/brand-campaigns/next-step';
import { RequestSection } from '@/components/brand-campaigns/request-section';
import { sectionsOf, type SectionName } from '@/components/brand-campaigns/sections';
import { SendForReview } from '@/components/brand-campaigns/send-for-review';
import { StateNotes } from '@/components/brand-campaigns/state-notes';
import { CampaignClipsCard } from '@/components/brand-clips/campaign-clips-card';
import { ActivityList } from '@/components/campaigns/activity-list';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { Pager } from '@/components/campaigns/pager';
import { SectionNav } from '@/components/campaigns/section-nav';
import { MoneyStrip } from '@/components/results/money-strip';
import { PerformanceBoard } from '@/components/results/performance-board';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'brand', section: 'campaigns' }, async ({ locale, params }) => namedIn(locale, isUuid(params.id) ? await campaignName(params.id) : null));

/** How many of its latest clips the page opens with. */
const LATEST = 4;
/** The order the cards stand in once the request has been sent: what was asked for then comes after what was made of it. */
const sentOrder: readonly SectionName[] = ['performance', 'content', 'instructions', 'request', 'terms', 'funding', 'pause', 'cancel', 'activity'];

/**
 * One campaign for the client's own people: where it stands and what is theirs to do, what it
 * came to, then what it is made of beside what was agreed, how the money stands and what happened. Who may act, and who sees
 * the money, is decided per member; everybody in the organisation may read the rest.
 */
export default async function BrandCampaignPage(props: PageProps<{ id: string }>) {
  const { locale, params, query } = await pageStart(props);
  const id = params.id;
  const { context, brand } = await requireBrand(`/brand/campaigns/${id}`);
  if (!isUuid(id)) notFound();
  const found = await brandCampaign(brand.org_id, id);
  if (!found) notFound();
  const { campaign, stats } = found;

  const offers = brandOffers({ campaign, brand });
  const [content, versions, timeline, returned, cancelled, rules, funding, clips, performance, report, latest, codes] = await Promise.all([
    campaignContent(id),
    campaignVersions(id),
    campaignTimeline(id, pageParam(query('activity') ?? undefined)),
    campaign.status === 'draft' && campaign.status_reason?.trim() ? timelineLatest(id, 'state', 'draft') : null,
    campaign.status === 'cancelled' && stats === null ? timelineLatest(id, 'state', 'cancelled') : null,
    offers.includes('add_content') ? uploadRules() : null,
    offers.includes('see_funding') ? campaignFunding(id) : null,
    stats !== null ? clipCounts({ side: 'brand', orgId: brand.org_id, campaignId: id }) : null,
    stats !== null ? brandPerformance(brand.org_id, id) : null,
    stats !== null ? campaignReport(id) : null,
    stats !== null ? brandClips(brand.org_id, { show: 'all', campaignId: id, page: 1 }) : null,
    stats !== null ? reasonCodes() : [],
  ]);
  const shownClips = latest?.rows.slice(0, LATEST) ?? [];
  const figures = await clipFigures('brand', shownClips);

  // An amount was due only once the terms were approved, not while they were being proposed.
  const agreed = cancelled === null || cancelled.from_status === 'approved';
  const sections = sectionsOf({
    status: campaign.status,
    offers,
    has: { performance: performance !== null, terms: campaign.pricing_model !== null, instructions: versions.length > 0, funding: agreed && funding !== null && funding.due !== null },
  });
  const shows = (section: SectionName) => sections.includes(section);
  // The row of figures is made when the campaign is activated: with it, the campaign ran.
  const next = nextStepOf({ campaign, offers, funded: funding?.funded ?? false, ran: stats !== null, now: new Date() });
  const t = await getTranslations('brandCampaigns.page');
  const awaiting = brandCan(brand, 'review_clips') ? (clips?.awaiting_opinion ?? 0) : 0;
  const before = cancelled?.from_status;
  const reached = stats !== null ? 'active' : before && before !== 'cancelled' ? before : 'draft';
  const settled = campaign.settled_at !== null;

  const request = <RequestSection campaign={campaign} canEdit={offers.includes('edit_draft')} locale={locale} />;
  const money = funding !== null && shows('funding') ? <FundingBlock campaign={campaign} funding={funding} locale={locale} /> : null;

  // Before a campaign runs, its terms alone make the side column long: the history then stands under the main one.
  const logUnder = stats === null && shows('terms') && campaign.pricing_model !== null;
  const log = (
    <section id="activity" className="scroll-mt-24">
      <Card title={t('activity.title')}>
        {/* Beside the rest it keeps to its own height and scrolls inside. */}
        <div role="region" aria-label={t('activity.title')} tabIndex={0} className="-mx-1 px-1 desk:max-h-[560px] desk:overflow-y-auto desk:[scrollbar-width:thin]">
          <ActivityList entries={timeline.rows} locale={locale} />
        </div>
        <Pager
          pathname={`/brand/campaigns/${id}`}
          query={{}}
          page={timeline.page}
          hasPrevious={timeline.hasPrevious}
          hasNext={timeline.hasNext}
          param="activity"
          anchor="activity"
        />
      </Card>
    </section>
  );

  return (
    <PanelShell context={context} panel="brand" current="campaigns">
      <DoneAlert done={query('done')} messages={{ created: t('done.created') }} />
      <CampaignHead
        campaign={campaign}
        brand={brand}
        stats={stats}
        counts={clips}
        reached={reached}
        next={next}
        action={
          awaiting > 0 || shows('send') || stats !== null || (campaign.status === 'approved' && shows('funding')) ? (
            <>
              {awaiting > 0 ? (
                <Link href={`/brand/clips?show=awaiting&campaign=${id}`} className={buttonClass()}>
                  {t('head.opinion', { count: awaiting, shown: formatCount(awaiting) })}
                </Link>
              ) : null}
              {shows('send') ? (
                <a href="#send" className={buttonClass()}>
                  {t('stage.toSend')}
                </a>
              ) : null}
              {campaign.status === 'approved' && shows('funding') ? (
                <a href="#funding" className={buttonClass('on-stage')}>
                  {t('nav.funding')}
                </a>
              ) : null}
              {stats !== null ? (
                <Link href={`/brand/reports/${id}`} className={buttonClass('on-stage')}>
                  {t('report')}
                </Link>
              ) : null}
            </>
          ) : null
        }
        locale={locale}
      />
      <StateNotes campaign={campaign} returned={returned} locale={locale} />
      <SectionNav label={t('nav.label')} sections={(shows('send') ? sections : sentOrder.filter(shows)).map((id) => ({ id, label: t(`nav.${id}`) }))} />
      {performance !== null && shows('performance') ? (
        <section id="performance" aria-label={t('nav.performance')} className="flex min-w-0 scroll-mt-24 flex-col gap-4 md:gap-5">
          <MoneyStrip
            money={performance}
            cost={performance.cost_per_1000}
            pricing={report?.pricing}
            simulated={performance.is_simulated}
            note={settled ? t('settledNote') : undefined}
            locale={locale}
          />
          <PerformanceBoard performance={performance} counts={clips} rows={report?.rows} allHref={`/brand/clips?campaign=${id}`} named={false} locale={locale} />
        </section>
      ) : null}
      {/* What the campaign is made of, beside what was agreed about it. On phones the second follows the first. */}
      <div className="grid min-w-0 items-start gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_340px] desk:grid-rows-[auto_1fr]">
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          {clips && clips.total > 0 ? (
            <CampaignClipsCard campaignId={id} counts={clips} asksOpinion={campaign.client_can_review} clips={shownClips} figures={figures} brand={brand} codes={codes} locale={locale} />
          ) : null}
          {shows('send') ? request : null}
          <ContentSection campaign={campaign} content={content} rules={rules} offers={offers} locale={locale} />
          {shows('instructions') ? <InstructionsSection campaign={campaign} versions={versions} locale={locale} /> : null}
          {shows('send') ? null : request}
        </div>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5 desk:row-span-2">
          {shows('send') ? <SendForReview campaign={campaign} content={content} /> : null}
          {campaign.status === 'approved' ? money : null}
          {shows('terms') ? <TermsSection campaign={campaign} locale={locale} /> : null}
          {campaign.status === 'approved' ? null : money}
          {shows('pause') || shows('cancel') ? <ActionsSection campaign={campaign} offers={offers} funding={funding} /> : null}
          {logUnder ? null : log}
        </div>
        {logUnder ? log : null}
      </div>
    </PanelShell>
  );
}
