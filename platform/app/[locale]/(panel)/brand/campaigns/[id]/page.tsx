import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCampaign, campaignContent, campaignFunding, campaignName, campaignTimeline, campaignVersions, timelineLatest, uploadRules } from '@/lib/campaigns/data';
import { clipCounts } from '@/lib/clips/data';
import { brandOffers } from '@/lib/campaigns/offers';
import { brandPerformance } from '@/lib/results/data';
import { Link } from '@/lib/i18n/navigation';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid, pageParam } from '@/lib/validation/campaigns';
import { ActionsSection } from '@/components/brand-campaigns/actions-section';
import { InstructionsSection, TermsSection } from '@/components/brand-campaigns/agreement-sections';
import { CampaignStage } from '@/components/brand-campaigns/campaign-stage';
import { ContentSection } from '@/components/brand-campaigns/content-section';
import { FundingBlock } from '@/components/brand-campaigns/funding-block';
import { nextStepOf } from '@/components/brand-campaigns/next-step';
import { RequestSection } from '@/components/brand-campaigns/request-section';
import { sectionsOf, type SectionName } from '@/components/brand-campaigns/sections';
import { SendForReview } from '@/components/brand-campaigns/send-for-review';
import { StateNotes } from '@/components/brand-campaigns/state-notes';
import { CampaignClipsCard } from '@/components/brand-clips/campaign-clips-card';
import { ActivityList } from '@/components/campaigns/activity-list';
import { BackLink } from '@/components/campaigns/back-link';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { SectionNav } from '@/components/campaigns/section-nav';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { PerformanceCard } from '@/components/results/performance-card';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'brand', section: 'campaigns' }, async ({ locale, params }) => namedIn(locale, isUuid(params.id) ? await campaignName(params.id) : null));

/**
 * One campaign for the client's own people: the request they complete and send, then what
 * the agency proposes, how the money stands and what happened. Who may act, and who sees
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
  const [content, versions, timeline, returned, cancelled, rules, funding, clips, performance] = await Promise.all([
    campaignContent(id),
    campaignVersions(id),
    campaignTimeline(id, pageParam(query('activity') ?? undefined)),
    campaign.status === 'draft' && campaign.status_reason?.trim() ? timelineLatest(id, 'state', 'draft') : null,
    campaign.status === 'cancelled' && stats === null ? timelineLatest(id, 'state', 'cancelled') : null,
    offers.includes('add_content') ? uploadRules() : null,
    offers.includes('see_funding') ? campaignFunding(id) : null,
    stats !== null ? clipCounts({ side: 'brand', orgId: brand.org_id, campaignId: id }) : null,
    stats !== null ? brandPerformance(brand.org_id, id) : null,
  ]);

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

  return (
    <PanelShell context={context} panel="brand" current="campaigns">
      <PageHeader
        eyebrow={<LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />}
        title={<LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />}
        chip={
          <>
            <CampaignStatusChip status={campaign.status} />
            {campaign.is_demo ? <DemoChip /> : null}
          </>
        }
        lead={
          <span dir="ltr" className="num">
            {campaign.code}
          </span>
        }
        action={<BackLink href="/brand/campaigns" label={t('back')} />}
      />
      <DoneAlert done={query('done')} messages={{ created: t('done.created') }} />
      <CampaignStage
        campaign={campaign}
        stats={stats}
        next={next}
        action={
          shows('send') ? (
            <a href="#send" className={buttonClass('on-stage')}>
              {t('stage.toSend')}
            </a>
          ) : null
        }
        locale={locale}
      />
      <StateNotes campaign={campaign} returned={returned} locale={locale} />
      <SectionNav label={t('nav.label')} sections={sections.map((id) => ({ id, label: t(`nav.${id}`) }))} />
      {performance !== null && shows('performance') ? (
        <section id="performance" className="scroll-mt-24">
          <PerformanceCard performance={performance} counts={clips} locale={locale} />
        </section>
      ) : null}
      <RequestSection campaign={campaign} canEdit={offers.includes('edit_draft')} locale={locale} />
      <ContentSection campaign={campaign} content={content} rules={rules} offers={offers} locale={locale} />
      {shows('send') ? <SendForReview campaign={campaign} content={content} /> : null}
      {shows('terms') ? <TermsSection campaign={campaign} locale={locale} /> : null}
      {shows('instructions') ? <InstructionsSection campaign={campaign} versions={versions} locale={locale} /> : null}
      {funding !== null && shows('funding') ? <FundingBlock campaign={campaign} funding={funding} locale={locale} /> : null}
      {shows('pause') || shows('cancel') ? <ActionsSection campaign={campaign} offers={offers} funding={funding} /> : null}
      <section id="activity" className="scroll-mt-24">
        <Card title={t('activity.title')}>
          <ActivityList entries={timeline.rows} locale={locale} />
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
      {clips ? <CampaignClipsCard campaignId={id} counts={clips} asksOpinion={campaign.client_can_review} /> : null}
      {stats !== null ? (
        <p>
          <Link href={`/brand/reports/${id}`} className={buttonClass('secondary')}>
            {t('report')}
          </Link>
        </p>
      ) : null}
    </PanelShell>
  );
}
