import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { campaignManagers, operations } from '@/lib/administration/data';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import {
  agencyCampaign,
  campaignContent,
  campaignFunding,
  campaignName,
  campaignParticipants,
  campaignTimeline,
  campaignVersions,
  fundingRecords,
  termsDefaults,
  timelineLatest,
  uploadRules,
} from '@/lib/campaigns/data';
import { clipCounts } from '@/lib/clips/data';
import { activationBlockers, agencyOffers } from '@/lib/campaigns/offers';
import { upkeep } from '@/lib/campaigns/upkeep';
import { Link } from '@/lib/i18n/navigation';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { campaignInvoices } from '@/lib/finance/data';
import { isUuid, pageParam } from '@/lib/validation/campaigns';
import { FundingSection } from '@/components/admin-campaign-deal/funding-section';
import { InstructionsSection } from '@/components/admin-campaign-deal/instructions-section';
import { TermsSection } from '@/components/admin-campaign-deal/terms-section';
import { ApprovalSection } from '@/components/admin-campaigns/approval-section';
import { CampaignHead } from '@/components/admin-campaigns/campaign-head';
import { ContentSection } from '@/components/admin-campaigns/content-section';
import { LifecycleSection } from '@/components/admin-campaigns/lifecycle-section';
import { ManagerSection } from '@/components/admin-campaigns/manager-section';
import { nextStepOf, whereNext } from '@/components/admin-campaigns/next-step';
import { ParticipantsSection } from '@/components/admin-campaigns/participants-section';
import { PauseRequest } from '@/components/admin-campaigns/pause-request';
import { RequestSection } from '@/components/admin-campaigns/request-section';
import { sectionsOf, type SectionName } from '@/components/admin-campaigns/sections';
import { SectionLinks } from '@/components/admin-ops/section-links';
import { CampaignClipsCard } from '@/components/admin-review/campaign-clips-card';
import { ActivityList } from '@/components/campaigns/activity-list';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { LaterNote } from '@/components/campaigns/later-note';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PanelShell } from '@/components/panel/panel-shell';

/** A list's place in the address; its first page has none. */
const placeOf = (page: number): string | undefined => (page > 1 ? String(page) : undefined);

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'campaigns' }, async ({ locale, params }) => namedIn(locale, isUuid(params.id) ? await campaignName(params.id) : null));

/**
 * The agency's one workplace for a campaign, from the request to the settlement. Campaign
 * managers run it; finance opens the same page and is offered the money part only.
 */
export default async function AdminCampaignPage(props: PageProps<{ id: string }>) {
  const { locale, params, query } = await pageStart(props);
  const id = params.id;
  const context = await requireAgency(`/admin/campaigns/${id}`, ['campaign_manager', 'finance']);
  if (!isUuid(id)) notFound();
  await upkeep();
  const found = await agencyCampaign(id);
  if (!found) notFound();
  const { campaign, client, stats } = found;

  const activityPage = pageParam(query('activity') ?? undefined);
  const peoplePage = pageParam(query('people') ?? undefined);
  const [content, versions, timeline, pauseRequest, funding, invoices, records, rules, participants, defaults, clips, managers, cancelled, overview] = await Promise.all([
    campaignContent(id),
    campaignVersions(id),
    campaignTimeline(id, activityPage),
    campaign.pause_requested_at !== null ? timelineLatest(id, 'pause_requested') : null,
    campaignFunding(id),
    agencyHas(context, ['finance']) ? campaignInvoices(id) : [],
    fundingRecords(id),
    uploadRules(),
    // The row of figures is made when the campaign is activated: before that nobody can have joined.
    stats ? campaignParticipants(id, peoplePage) : null,
    campaign.status === 'in_review' ? termsDefaults() : null,
    stats ? clipCounts({ side: 'agency', campaignId: id }) : null,
    agencyHas(context, ['campaign_manager']) && campaign.status !== 'settled' && campaign.status !== 'cancelled' ? campaignManagers() : null,
    campaign.status === 'cancelled' && !stats ? timelineLatest(id, 'state', 'cancelled') : null,
    // Already read by the menu beside every page.
    operations(),
  ]);

  const now = new Date();
  const funded = funding?.funded ?? false;
  const offers = agencyOffers({ campaign, roles: context.agency_roles, funded });
  const blockers = campaign.status === 'approved' ? activationBlockers(campaign, funding, now) : [];
  const sections = sectionsOf({
    status: campaign.status,
    offers,
    has: { terms: campaign.pricing_model !== null, instructions: versions.length > 0, funding: funded || records.length > 0, run: stats !== null },
  });
  const shows = (section: SectionName) => sections.includes(section);
  const t = await getTranslations('adminCampaigns.page');
  const next = nextStepOf({ campaign, offers, funded, blockers });
  const before = cancelled?.from_status;
  // From its approval to its settlement a campaign is steered; before and after, it is read.
  const steered = campaign.status === 'approved' || campaign.status === 'active' || campaign.status === 'paused' || campaign.status === 'completed';

  const sided = shows('lifecycle') || clips !== null || managers !== null || funded || campaign.settled_at !== null;

  const activity = (
    <div className={`flex min-w-0 flex-col gap-4 desk:col-start-2 ${sided ? 'desk:row-start-2' : 'desk:row-start-1'}`}>
      <section id="activity" className="min-w-0 scroll-mt-24">
        <Card title={t('activity.title')}>
          <ActivityList entries={timeline.rows} locale={locale} />
          <Pager
            pathname={`/admin/campaigns/${id}`}
            query={{ people: placeOf(peoplePage) }}
            page={timeline.page}
            hasPrevious={timeline.hasPrevious}
            hasNext={timeline.hasNext}
            param="activity"
            anchor="activity"
          />
        </Card>
      </section>
      <LaterNote items={['top_up']} />
    </div>
  );

  const work = (
    <div className="flex min-w-0 flex-col gap-4 desk:col-start-1 desk:row-span-2 desk:row-start-1">
      {shows('pause-request') ? <PauseRequest campaign={campaign} askedBy={pauseRequest?.actor_name ?? null} locale={locale} /> : null}
      <RequestSection campaign={campaign} content={content} offers={offers} locale={locale} />
      {shows('terms') ? <TermsSection campaign={campaign} canEdit={offers.includes('set_terms')} defaults={defaults} locale={locale} /> : null}
      {shows('instructions') ? (
        <InstructionsSection
          campaign={campaign}
          versions={versions}
          mode={offers.includes('publish_first') ? 'first' : offers.includes('publish_next') ? 'next' : 'read'}
          locale={locale}
        />
      ) : null}
      {shows('approval') ? <ApprovalSection campaign={campaign} versions={versions} /> : null}
      {shows('funding') ? (
        <FundingSection
          campaign={campaign}
          funding={funding}
          records={records}
          invoices={invoices}
          can={{ record: offers.includes('record_funding'), confirm: offers.includes('confirm_funding'), settle: offers.includes('settle') }}
          locale={locale}
        />
      ) : null}
      <ContentSection campaign={campaign} content={content} rules={rules} offers={offers} locale={locale} />
      {participants ? (
        <ParticipantsSection campaign={campaign} participants={participants} joined={stats?.clippers_count ?? 0} offers={offers} query={{ activity: placeOf(activityPage) }} locale={locale} />
      ) : null}
    </div>
  );

  const side = sided ? (
    <div className="flex min-w-0 flex-col gap-4 desk:col-start-2 desk:row-start-1">
      {clips ? <CampaignClipsCard campaignId={id} counts={clips} roles={context.agency_roles} /> : null}
      {funded || campaign.settled_at !== null ? (
        <Link href={`/admin/reports/${id}`} className={buttonClass('secondary')}>
          {t('report')}
        </Link>
      ) : null}
      {shows('lifecycle') ? <LifecycleSection campaign={campaign} offers={offers} blockers={blockers} locale={locale} /> : null}
      {managers ? <ManagerSection campaignId={id} current={campaign.managed_by} managers={managers} /> : null}
    </div>
  ) : null;

  return (
    <PanelShell context={context} panel="admin" current="campaigns">
      <DoneAlert done={query('done')} messages={{ created: t('done.created') }} />
      <CampaignHead
        campaign={campaign}
        client={{ ...client, href: agencyHas(context, ['campaign_manager']) ? `/admin/clients/${client.id}` : null }}
        stats={stats}
        money={overview?.running?.find((running) => running.id === id) ?? null}
        reached={stats ? 'active' : before && before !== 'cancelled' ? before : 'draft'}
        next={next}
        act={whereNext({ campaign, next, offers, versions: versions.length })}
        locale={locale}
      />
      <SectionLinks label={t('nav.label')} sections={sections.map((id) => ({ id, label: t(`nav.${id}`) }))} />
      <div className="grid min-w-0 items-start gap-4 desk:grid-cols-[minmax(0,1fr)_320px] desk:grid-rows-[auto_1fr]">
        {/* On phones what is steered comes before what is read; beside each other there is room for both. */}
        {steered ? side : work}
        {steered ? work : side}
        {activity}
      </div>
    </PanelShell>
  );
}
