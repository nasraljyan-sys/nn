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
import { formatPercent } from '@/lib/format';
import { myClipperApplication } from '@/lib/panel/data';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { CampaignClipsCard } from '@/components/clipper-clips/campaign-clips-card';
import { JoinForm } from '@/components/clipper-campaigns/join-form';
import { LeaveCampaign } from '@/components/clipper-campaigns/leave-campaign';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { StateNotice } from '@/components/clipper-campaigns/state-notice';
import { rewardsOf, showsBudget, standingKindOf } from '@/components/clipper-campaigns/view';
import { Amount } from '@/components/campaigns/amount';
import { BackLink } from '@/components/campaigns/back-link';
import { ClipperContentList } from '@/components/campaigns/content-list';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { InstructionsView } from '@/components/campaigns/instructions-view';
import { LaterNote } from '@/components/campaigns/later-note';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { PercentBar } from '@/components/campaigns/percent-bar';
import { PlatformMarks } from '@/components/campaigns/platform-marks';
import { CampaignStatusChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { ClipperTermsList } from '@/components/campaigns/terms-list';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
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
  const tp = await getTranslations('panel');

  const frame = (children: ReactNode) => (
    <PanelShell context={context} panel="clipper" current="campaigns">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} action={<BackLink href="/clipper/campaigns" label={t('back')} />} />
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
        <p className="text-body max-w-[60ch] text-blue-on">{t('gone.body')}</p>
        <div>
          <Link href="/clipper/campaigns" className={buttonClass('on-stage')}>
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
  const tc = await getTranslations('clipperCampaigns.card');

  const about: Definition[] = [{ label: tt('platforms'), value: <PlatformMarks platforms={campaign.platforms} /> }];
  if (campaign.category?.trim()) about.push({ label: tt('category'), value: <FreeText text={campaign.category} /> });
  if (campaign.objective?.trim()) about.push({ label: tt('objective'), value: <FreeText text={campaign.objective} />, wide: true });
  if (campaign.audience_note?.trim()) about.push({ label: tt('audience_note'), value: <FreeText text={campaign.audience_note} />, wide: true });

  return (
    <PanelShell context={context} panel="clipper" current="campaigns">
      <PageHeader
        eyebrow={<LocalText ar={campaign.brand_name_ar} en={campaign.brand_name_en} locale={locale} />}
        title={<LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />}
        chip={
          <>
            <CampaignStatusChip status={campaign.status} />
            {campaign.participation !== null ? <ParticipantChip status={campaign.participation} /> : null}
            {campaign.is_demo ? <DemoChip /> : null}
          </>
        }
        action={<BackLink href="/clipper/campaigns" label={t('back')} />}
      />
      <Stage compact>
        <dl className="flex flex-wrap gap-x-12 gap-y-4">
          {rewardsOf(campaign).map((reward) => (
            <div key={reward.kind} className="flex flex-col gap-1">
              <dt className="text-small font-semibold text-blue-on">{tt(reward.kind)}</dt>
              <dd>
                <Amount halalas={reward.halalas} locale={locale} size="stage" />
              </dd>
            </div>
          ))}
        </dl>
        {showsBudget(campaign) ? (
          <div className="max-w-md">
            <PercentBar
              tone="on-stage"
              label={tc('budget')}
              percent={campaign.budget_remaining_pct}
              valueText={formatPercent(campaign.budget_remaining_pct ?? 0, locale)}
              emptyText={tc('budgetUnknown')}
            />
          </div>
        ) : null}
        {joinOffer ? (
          <div className="pt-1">
            <a href="#join" className={buttonClass('on-stage')}>
              {t(joinOffer === 'join' ? 'toJoin' : 'toAccept')}
            </a>
          </div>
        ) : null}
      </Stage>
      <StateNotice campaign={campaign} view={view} offers={offers} standing={standing} versions={versions} removalReason={removalReason} now={now} />
      <Card title={t('about.title')}>
        <DefinitionList columns={2} items={about} />
      </Card>
      <Card title={t('terms.title')} lead={t('terms.lead')}>
        <ClipperTermsList campaign={campaign} locale={locale} />
      </Card>
      <Card title={t('instructions.title')} lead={t('instructions.lead')}>
        {versions.length > 0 ? (
          <InstructionsView versions={versions} current={version} accepted={campaign.accepted_terms_version} locale={locale} />
        ) : (
          <p className="text-body text-muted">{t('instructions.empty')}</p>
        )}
      </Card>
      <JoinForm campaignId={campaign.id} version={version ?? 0} offer={joinOffer} joined={campaign.participation === 'joined'} />
      {content ? (
        <Card title={t('content.title')} lead={t('content.lead')}>
          <ClipperContentList items={content} locale={locale} empty={t('content.empty')} />
        </Card>
      ) : joinOffer === 'join' ? (
        <Card title={t('content.title')}>
          <p className="text-body text-muted">{t('content.afterJoining')}</p>
        </Card>
      ) : null}
      <LeaveCampaign campaignId={campaign.id} offered={offers.includes('leave')} left={campaign.participation === 'left'} />
      {counts ? <CampaignClipsCard campaignId={campaign.id} counts={counts} standing={submitStandingOf(campaign, standing, now)} /> : null}
      <LaterNote items={['views', 'earnings']} />
    </PanelShell>
  );
}
