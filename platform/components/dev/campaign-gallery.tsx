import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { campaignContent, uploadRules } from '@/lib/campaigns/data';
import type { CampaignRow, ClipperCampaign, ClipperContentItem, ContentItem, TermsVersion, TimelineEntry, UploadRules } from '@/lib/campaigns/types';
import { acceptedTypes, campaignStatuses, clientStatuses, clipperStatuses, fundingStates, participantStatuses, platforms } from '@/lib/campaigns/vocabulary';
import { missingWords } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { ActivityList } from '@/components/campaigns/activity-list';
import { Amount } from '@/components/campaigns/amount';
import { BackLink } from '@/components/campaigns/back-link';
import { ClipperContentList, ContentList } from '@/components/campaigns/content-list';
import { ContentUploader } from '@/components/campaigns/content-uploader';
import { DayField } from '@/components/campaigns/day-field';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Fold } from '@/components/campaigns/fold';
import { InstructionsView } from '@/components/campaigns/instructions-view';
import { LaterNote } from '@/components/campaigns/later-note';
import { LongText } from '@/components/campaigns/long-text';
import { MissingList } from '@/components/campaigns/missing-list';
import { PercentField, WholeNumberField } from '@/components/campaigns/number-fields';
import { Pager } from '@/components/campaigns/pager';
import { PercentBar } from '@/components/campaigns/percent-bar';
import { PlatformMarks } from '@/components/campaigns/platform-marks';
import { CampaignStatusChip, ClientStatusChip, ClipperStatusChip, FundingStateChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { ClipperTermsList, RequestList, TermsList } from '@/components/campaigns/terms-list';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { DemoCommands, DemoDraftForm, DemoLinkForm, DemoReasonDialogs, DemoUploadRows } from './campaign-demo';

const at = '2026-12-20T09:30:00Z';
const id = (last: number) => `00000000-0000-4000-8000-${String(last).padStart(12, '0')}`;
const sampleRules: UploadRules = { types: [...acceptedTypes], limits_mb: { video: 1024, image: 20, document: 20 }, max_items: 60 };

async function live(campaignId: string): Promise<{ items: ContentItem[]; rules: UploadRules } | null> {
  try {
    const rules = await uploadRules();
    return rules && { rules, items: await campaignContent(campaignId) };
  } catch {
    // Not signed in, or not this account's campaign.
    return null;
  }
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="text-label font-semibold text-muted">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/**
 * The gallery's campaign group: every component of components/campaigns with invented data.
 * With `campaignId`, the uploader and the content list of that campaign, for real.
 */
export async function CampaignGallery({ locale, campaignId }: { locale: Locale; campaignId: string | null }) {
  const t = await getTranslations('gallery.campaigns');
  const ts = await getTranslations('campaigns.status');

  const campaign: CampaignRow = {
    id: id(1),
    org_id: id(2),
    code: 'CM-0042',
    title_ar: t('campaignTitle'),
    title_en: null,
    objective: t('objective'),
    audience_note: t('audience'),
    category: t('category'),
    platforms: ['tiktok', 'instagram', 'youtube'],
    requested_budget: 5_000_000,
    pricing_model: 'hybrid',
    rate_per_1000: 500,
    fixed_reward: 2_500,
    rewards_budget: 4_000_000,
    fee_model: { type: 'percent_min', percent: 12.5, minimum: 300_000 },
    fee_amount: 500_000,
    min_views: 1_000,
    min_views_mode: 'threshold',
    clip_cap: 75_000,
    clipper_cap: null,
    starts_at: '2026-12-27T21:00:00Z',
    ends_at: '2027-02-27T21:00:00Z',
    earning_window_days: 30,
    hold_days: 7,
    review_reserve_pct: 10,
    close_submissions_pct: 90,
    client_can_review: true,
    audience_rule: t('rule'),
    status: 'active',
    status_reason: null,
    completion_reason: null,
    completed_at: null,
    current_terms_version: 2,
    submissions_closed_at: null,
    settled_at: null,
    pause_requested_at: null,
    pause_requested_by: null,
    pause_request_note: null,
    managed_by: null,
    created_by: null,
    created_at: at,
    updated_at: at,
    is_demo: true,
    cover_file_id: null,
    cover_allowed_by: null,
  };
  const forClipper: ClipperCampaign = {
    id: campaign.id,
    code: campaign.code,
    title_ar: campaign.title_ar,
    title_en: null,
    brand_name_ar: t('clientB'),
    brand_name_en: null,
    objective: campaign.objective,
    audience_note: campaign.audience_note,
    category: campaign.category,
    platforms: campaign.platforms,
    pricing_model: 'cpm',
    rate_per_1000: campaign.rate_per_1000,
    fixed_reward: null,
    min_views: campaign.min_views,
    min_views_mode: 'threshold',
    clip_cap: campaign.clip_cap,
    clipper_cap: 300_000,
    starts_at: campaign.starts_at,
    ends_at: campaign.ends_at,
    earning_window_days: campaign.earning_window_days,
    hold_days: campaign.hold_days,
    audience_rule: null,
    status: 'active',
    submissions_closed_at: null,
    current_terms_version: 2,
    accepted_terms_version: 1,
    joined: true,
    participation: 'joined',
    budget_remaining_pct: 62,
    is_demo: true,
    cover_file_id: null,
  };
  const versions: TermsVersion[] = [
    { version: 2, body_ar: t('bodyNew'), body_en: t('bodyNew'), requirements: { hashtags: [t('tagA'), t('tagB')], disclosure: true }, change_note: t('changeNote'), published_at: '2026-12-21T12:00:00Z' },
    { version: 1, body_ar: t('bodyOld'), body_en: null, requirements: { hashtags: [], disclosure: true }, change_note: null, published_at: at },
  ];
  const item = (last: number, part: Partial<ContentItem>): ContentItem => ({
    id: id(last),
    kind: 'raw',
    title: null,
    url: null,
    file_id: null,
    mime: null,
    size_bytes: null,
    visible_to_clippers: true,
    created_at: at,
    added_by_name: t('personA'),
    added_by_side: 'brand',
    ...part,
  });
  const items: ContentItem[] = [
    item(11, { title: t('itemRaw'), file_id: id(21), mime: 'video/mp4', size_bytes: 734_003_200 }),
    item(12, { kind: 'brief', title: t('itemBrief'), file_id: id(22), mime: 'application/pdf', size_bytes: 1_258_291, visible_to_clippers: false, added_by_name: t('personB'), added_by_side: 'agency' }),
    item(13, { title: t('itemLink'), url: 'https://files.example.com/shared/season-two/raw-shots/a-very-long-folder-name-that-does-not-fit' }),
    item(14, { kind: 'other', title: t('itemBroken'), url: 'files.example.com/episode' }),
  ];
  const forClippers: ClipperContentItem[] = items.slice(0, 3).map(({ id: itemId, kind, title, url, file_id, mime, size_bytes }) => ({ id: itemId, kind, title, url, file_id, mime, size_bytes }));
  const step = (kind: TimelineEntry['kind'], part: Partial<TimelineEntry> = {}): TimelineEntry => ({
    at,
    kind,
    from_status: null,
    to_status: null,
    reason: null,
    actor_name: t('personB'),
    actor_side: 'agency',
    on_behalf: null,
    subject: null,
    content_kind: null,
    terms_version: null,
    amount: null,
    simulated: null,
    ...part,
  });
  const entries: TimelineEntry[] = [
    step('state', { from_status: 'active', to_status: 'completed', reason: 'ended', actor_name: null, actor_side: null }),
    step('funding_confirmed', { amount: 4_500_000, simulated: true }),
    step('instructions_published', { terms_version: 2 }),
    step('state', { from_status: 'in_review', to_status: 'draft', reason: t('returnReason') }),
    step('content_added', { subject: t('itemRaw'), content_kind: 'raw', actor_name: t('personA'), actor_side: 'brand' }),
    step('created', { actor_name: t('personA'), actor_side: 'brand' }),
  ];
  const real = campaignId === null ? null : await live(campaignId);

  return (
    <>
      <div className="flex max-w-[70ch] flex-col gap-2">
        <div>
          <DemoChip />
        </div>
        <h2 className="t-h2">{t('title')}</h2>
        <p className="text-body text-muted">{t('lead')}</p>
      </div>

      {campaignId === null ? null : (
        <Card title={t('ContentUploaderLive')}>
          {real === null ? (
            <Alert tone="wait">{t('liveUnavailable')}</Alert>
          ) : (
            <>
              <ContentUploader campaignId={campaignId} rules={real.rules} itemsLeft={real.rules.max_items - real.items.length} />
              <ContentList items={real.items} can={{ remove: true, toggle: false }} showVisibility={false} locale={locale} empty={t('liveEmpty')} />
            </>
          )}
        </Card>
      )}

      <Card title={t('StatusChips')}>
        <div className="grid gap-5 md:grid-cols-2">
          <Labelled label={t('chipsCampaign')}>
            {campaignStatuses.map((status) => (
              <CampaignStatusChip key={status} status={status} />
            ))}
          </Labelled>
          <Labelled label={t('chipsFunding')}>
            {fundingStates.map((state) => (
              <FundingStateChip key={state} state={state} />
            ))}
          </Labelled>
          <Labelled label={t('chipsClipper')}>
            {clipperStatuses.map((status) => (
              <ClipperStatusChip key={status} status={status} />
            ))}
          </Labelled>
          <Labelled label={t('chipsParticipant')}>
            {participantStatuses.map((status) => (
              <ParticipantChip key={status} status={status} />
            ))}
          </Labelled>
          <Labelled label={t('chipsClient')}>
            {clientStatuses.map((status) => (
              <ClientStatusChip key={status} status={status} />
            ))}
          </Labelled>
          <Labelled label={t('PlatformMarks')}>
            <PlatformMarks platforms={[...platforms]} />
          </Labelled>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('Amount')}>
          <DefinitionList
            columns={2}
            items={[
              { label: t('amountPlain'), value: <Amount halalas={124_050} locale={locale} /> },
              { label: t('amountNone'), value: <Amount halalas={null} locale={locale} /> },
              { label: t('amountSimulated'), value: <Amount halalas={4_500_000} locale={locale} simulated /> },
              { label: t('amountStat'), value: <Amount halalas={4_500_000} locale={locale} size="stat" /> },
            ]}
          />
        </Card>
        <Card title={t('DefinitionList')}>
          <DefinitionList
            items={[
              { label: t('defA'), value: <bdi className="num font-bold">{campaign.code}</bdi> },
              { label: t('defB'), value: t('clientB'), note: t('defNote') },
              { label: t('defC'), value: formatDateTime(at, locale) },
            ]}
          />
        </Card>
      </div>

      <Card title={t('RequestList')}>
        <RequestList campaign={campaign} locale={locale} />
      </Card>
      <Card title={t('TermsList')}>
        <TermsList campaign={campaign} show="agency" locale={locale} />
      </Card>
      <Card title={t('TermsListBrand')}>
        <TermsList campaign={{ ...campaign, pricing_model: 'fixed', fee_model: { type: 'fixed', amount: 500_000 } }} show="brand" locale={locale} />
      </Card>
      <Card title={t('ClipperTermsList')}>
        <ClipperTermsList campaign={forClipper} locale={locale} />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('LongText')}>
          <LongText ar={t('longText')} en={locale === 'en' ? t('longText') : null} locale={locale} />
        </Card>
        <Card title={t('Fold')}>
          <Fold summary={t('foldSummary')}>
            <p className="text-body text-muted">{t('rule')}</p>
          </Fold>
        </Card>
      </div>

      <Card title={t('InstructionsView')}>
        <InstructionsView versions={versions} current={2} accepted={1} locale={locale} />
      </Card>

      <Card title={t('ContentUploader')} lead={t('uploaderLead')}>
        <ContentUploader campaignId={campaign.id} rules={sampleRules} itemsLeft={57} />
      </Card>
      <Card title={t('UploadRow')}>
        <DemoUploadRows />
      </Card>
      <Card title={t('LinkForm')}>
        <DemoLinkForm />
      </Card>

      <Card title={t('ContentList')}>
        <ContentList items={items} can={{ remove: true, toggle: true }} showVisibility locale={locale} empty={t('contentEmpty')} />
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('ClipperContentList')}>
          <ClipperContentList items={forClippers} locale={locale} empty={t('contentEmpty')} />
        </Card>
        <Card title={t('ContentListEmpty')}>
          <ContentList items={[]} can={{ remove: false, toggle: false }} showVisibility={false} locale={locale} empty={t('contentEmpty')} />
        </Card>
      </div>

      <Card title={t('ActivityList')}>
        <ActivityList entries={entries} locale={locale} />
      </Card>

      <Card title={t('FilterLinks')}>
        <FilterLinks
          label={t('filterLabel')}
          pathname="/dev/components"
          param="status"
          current="active"
          options={[{ value: undefined, label: t('filterAll') }, ...campaignStatuses.map((status) => ({ value: status, label: ts(status) }))]}
        />
      </Card>
      <Card title={t('Pager')}>
        <Pager pathname="/dev/components" query={{ status: 'active' }} page={2} hasPrevious hasNext />
      </Card>

      <Card title={t('ReasonDialog')}>
        <DemoReasonDialogs />
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('CommandButton')}>
          <DemoCommands />
        </Card>
        <Card title={t('MissingList')}>
          <MissingList title={t('missingTitle')} words={missingWords.slice(0, 5)} />
        </Card>
      </div>

      <Card title={t('NumberFields')}>
        <div className="grid gap-5 md:grid-cols-2">
          <DayField name="g_day_start" label={t('dayLabel')} hint={t('dayHint')} defaultValue="2026-12-28" min="2026-12-23" required />
          <DayField name="g_day_end" label={t('dayEnd')} defaultValue="2026-12-20" error={t('dayError')} />
          <PercentField name="g_percent" label={t('percentLabel')} defaultValue="12.5" />
          <WholeNumberField name="g_whole" label={t('wholeLabel')} defaultValue="1000" />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card title={t('PercentBar')}>
          <PercentBar label={t('barLabel')} percent={62} valueText={t('barValue')} emptyText={t('barEmpty')} />
          <PercentBar label={t('barLabel')} percent={null} valueText="" emptyText={t('barEmpty')} />
        </Card>
        <Card title={t('DoneAlert')}>
          <DoneAlert done="draft" messages={{ draft: t('doneText') }} />
        </Card>
        <Card title={t('BackLink')}>
          <div>
            <BackLink href="/dev/components" label={t('backText')} />
          </div>
        </Card>
      </div>
      <Card title={t('LaterNote')}>
        <LaterNote items={['top_up']} />
      </Card>

      <Card title={t('DraftFormCreate')}>
        <DemoDraftForm
          clients={[
            { id: id(31), name: t('clientA') },
            { id: id(32), name: t('clientB') },
          ]}
        />
      </Card>
      <Card title={t('DraftFormEdit')}>
        <DemoDraftForm
          campaign={{
            id: campaign.id,
            title_ar: campaign.title_ar,
            title_en: campaign.title_en,
            objective: campaign.objective,
            audience_note: campaign.audience_note,
            category: campaign.category,
            platforms: campaign.platforms,
            requested_budget: campaign.requested_budget,
          }}
        />
      </Card>
    </>
  );
}
