import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipperCampaign, clipperCampaignName, clipperContent } from '@/lib/campaigns/data';
import { clipperOffers, clipperViewOf } from '@/lib/campaigns/offers';
import { myClipperProfile } from '@/lib/campaigns/people-data';
import { clipCounts } from '@/lib/clips/data';
import { submitStandingOf } from '@/lib/clips/offers';
import { myClipperApplication } from '@/lib/panel/data';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { CampaignClipsCard } from '@/components/clipper-clips/campaign-clips-card';
import { AsRows } from '@/components/clipper-campaigns/as-rows';
import { CampaignHead } from '@/components/clipper-campaigns/campaign-head';
import { JoinForm } from '@/components/clipper-campaigns/join-form';
import { LeaveCampaign } from '@/components/clipper-campaigns/leave-campaign';
import { RewardCalculator } from '@/components/clipper-campaigns/reward-calculator';
import { exampleTermsOf } from '@/components/clipper-campaigns/reward-example';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { StateNotice } from '@/components/clipper-campaigns/state-notice';
import { TitleChip } from '@/components/clipper-campaigns/title-chip';
import { showsBudget, standingKindOf } from '@/components/clipper-campaigns/view';
import { BackLink } from '@/components/campaigns/back-link';
import { ClipperContentList } from '@/components/campaigns/content-list';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { InstructionsView } from '@/components/campaigns/instructions-view';
import { FreeText } from '@/components/campaigns/long-text';
import { ClipperTermsList } from '@/components/campaigns/terms-list';
import { ActionBar } from '@/components/ui/action-bar';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tag } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'clipper', section: 'campaigns' }, async ({ t, locale, params }) => namedIn(locale, isUuid(params.id) ? await clipperCampaignName(params.id) : null) ?? t('clipperCampaigns.page.title'));

/**
 * One campaign for a clipper: what it pays, what it asks, joining it, and then its content.
 * It reads only what the database shows clippers: no amount of the budget and no fee (BR-8.3).
 */
export default async function ClipperCampaignPage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const id = params.id;
  const context = await requireClipper(`/clipper/campaigns/${id}`);
  if (!isUuid(id)) notFound();
  const standing = context.clipper?.status ?? 'applied';
  const found = await clipperCampaign(id);
  const t = await getTranslations('clipperCampaigns.page');

  const frame = (children: ReactNode) => (
    <PanelShell context={context} panel="clipper" current="campaigns">
      <PageHeader title={t('title')} action={<BackLink href="/clipper/campaigns" label={t('back')} />} />
      {children}
    </PanelShell>
  );
  if (!found) {
    // Whether there is such a campaign is not said to somebody who may not see any.
    if (standing === 'approved') notFound();
    const [applicant, profile] = await Promise.all([standing === 'applied' ? myClipperApplication(context.user_id) : null, standing === 'suspended' ? myClipperProfile() : null]);
    return frame(<StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} reason={profile?.suspension_reason} />);
  }
  if (found.kind === 'gone') {
    return frame(
      <Stage compact titleAs="h2" title={t('gone.title')}>
        <p className="text-body max-w-[60ch] text-muted">{t('gone.body')}</p>
        <div>
          <Link href="/clipper/campaigns" className={buttonClass()}>
            {t('gone.action')}
          </Link>
        </div>
      </Stage>,
    );
  }

  const { campaign, versions, removalReason } = found;
  const now = new Date();
  const view = clipperViewOf({ row: campaign, standing, now });
  const offers = clipperOffers(view, campaign, now);
  const version = campaign.current_terms_version;
  const joinOffer = version === null ? null : offers.includes('join') ? 'join' : offers.includes('accept_new_version') ? 'accept_new_version' : null;
  const [content, counts] = await Promise.all([
    offers.includes('download') ? clipperContent(id) : null,
    campaign.participation !== null ? clipCounts({ side: 'clipper', campaignId: id }) : null,
  ]);
  const tt = await getTranslations('campaigns.terms');
  const ts = await getTranslations('clipperClips.campaignCard');
  const submitStanding = submitStandingOf(campaign, standing, now);
  const example = showsBudget(campaign) ? exampleTermsOf(campaign) : null;

  const about: Definition[] = [];
  if (campaign.objective?.trim()) about.push({ label: tt('objective'), value: <FreeText text={campaign.objective} /> });
  if (campaign.audience_note?.trim()) about.push({ label: tt('audience_note'), value: <FreeText text={campaign.audience_note} /> });
  if (campaign.category?.trim()) about.push({ label: tt('category'), value: <FreeText text={campaign.category} /> });

  // The one thing to do here: join, accept a later version, or send a clip.
  const action = (variant: 'on-stage' | 'primary') =>
    joinOffer ? (
      <a href="#join" className={buttonClass(variant)}>
        {t(joinOffer === 'join' ? 'toJoin' : 'toAccept')}
      </a>
    ) : counts && submitStanding === 'open' ? (
      <Link href={`/clipper/clips/submit?campaign=${campaign.id}`} className={buttonClass(variant)}>
        <Icon name="plus" className="size-[18px]" />
        {ts('submit')}
      </Link>
    ) : null;

  const instructions = (
    <div key="instructions" id="instructions" className="min-w-0 scroll-mt-24">
      <Card title={t('instructions.title')} lead={t('instructions.lead')}>
        {versions.length > 0 ? (
          <InstructionsView versions={versions} current={version} accepted={campaign.accepted_terms_version} locale={locale} />
        ) : (
          <p className="text-body text-muted">{t('instructions.empty')}</p>
        )}
        {joinOffer === 'join' ? (
          <p className="text-small flex items-center gap-2.5 border-t border-line-soft pt-3.5 text-muted">
            <Icon name="lock" className="size-[18px]" />
            {t('content.afterJoining')}
          </p>
        ) : null}
      </Card>
    </div>
  );
  const material = content ? (
    <Card key="content" title={t('content.title')} lead={t('content.lead')}>
      <ClipperContentList items={content} locale={locale} empty={t('content.empty')} />
    </Card>
  ) : null;
  const calculator = example ? (
    <Card key="example" title={t('example.title')} action={<TitleChip><Tag>{t('example.label')}</Tag></TitleChip>}>
      <RewardCalculator terms={example} />
    </Card>
  ) : null;
  // These two stay on the page after their command, to say what it did: a key keeps each the same one wherever it stands.
  const join = <JoinForm key="join" campaignId={campaign.id} version={version ?? 0} offer={joinOffer} joined={campaign.participation === 'joined'} />;
  const leave = <LeaveCampaign key="leave" campaignId={campaign.id} offered={offers.includes('leave')} left={campaign.participation === 'left'} />;
  const terms = (
    <Card key="terms" title={t('terms.title')} lead={t('terms.lead')}>
      <AsRows>
        <ClipperTermsList campaign={campaign} locale={locale} />
      </AsRows>
    </Card>
  );
  const aboutCard =
    about.length > 0 ? (
      <Card key="about" title={t('about.title')}>
        <DefinitionList columns={2} items={about} />
      </Card>
    ) : null;
  const mine = counts ? <CampaignClipsCard key="mine" campaignId={campaign.id} counts={counts} standing={submitStanding} /> : null;

  const barAction = action('primary');
  return (
    <PanelShell context={context} panel="clipper" current="campaigns">
      <div className="-my-2 sm:-ms-4">
        <BackLink href="/clipper/campaigns" label={t('back')} />
      </div>
      <CampaignHead campaign={campaign} action={action('on-stage')} locale={locale} />
      {/* An open door is said by the join card itself. */}
      {view === 'open' && joinOffer === 'join' ? null : (
        <StateNotice campaign={campaign} view={view} offers={offers} standing={standing} versions={versions} removalReason={removalReason} now={now} />
      )}
      <div className="grid min-w-0 items-start gap-4 md:gap-5 desk:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          {joinOffer ? [instructions, material, calculator, aboutCard] : [material, instructions, calculator, aboutCard]}
        </div>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          {joinOffer === 'join' ? [leave, terms, join, mine] : offers.includes('leave') ? [join, mine, terms, leave] : [join, leave, mine, terms]}
        </div>
      </div>
      {barAction ? (
        <div className="contents lg:hidden">
          <ActionBar>{barAction}</ActionBar>
        </div>
      ) : null}
    </PanelShell>
  );
}
