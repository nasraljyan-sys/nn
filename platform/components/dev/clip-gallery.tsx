import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { ClipDetail, Round } from '@/lib/clips/types';
import { accountStates, clipStatuses, opinionDecisions } from '@/lib/clips/vocabulary';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { ClipCountsList } from '@/components/clips/clip-counts-list';
import { ClipFacts } from '@/components/clips/clip-facts';
import { ClipInstructions } from '@/components/clips/clip-instructions';
import { ClipLink } from '@/components/clips/clip-link';
import { ClipRounds } from '@/components/clips/clip-rounds';
import { ClipRow } from '@/components/clips/clip-row';
import { Handle } from '@/components/clips/handle';
import { AccountStateChip, ClipStatusChip, OpinionChip, ResubmittedChip } from '@/components/clips/status-chips';
import { TimeLeft, WaitedSince } from '@/components/clips/time-left';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { LocalText } from '@/components/campaigns/long-text';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { DemoDecisionDialogs } from './clip-demo';

const at = '2026-12-20T09:30:00Z';
const HOUR = 3_600_000;
// Reserved for examples: these lead to nobody's clip and nobody's profile.
const url = 'https://example.com/@sample.clipper/video/7000000000000000000';
const profile = 'https://example.com/@sample.clipper';

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="text-label font-semibold text-muted">{label}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/** The gallery's clip group: every component of components/clips with invented data. */
export async function ClipGallery({ locale }: { locale: Locale }) {
  const t = await getTranslations('gallery.clips');
  const from = (hours: number) => new Date(new Date().getTime() + hours * HOUR).toISOString();
  const clip: Pick<ClipDetail['clip'], 'platform' | 'submitted_at' | 'resubmitted_at' | 'resubmission_count' | 'terms_version'> = {
    platform: 'tiktok',
    submitted_at: at,
    resubmitted_at: null,
    resubmission_count: 0,
    terms_version: 2,
  };
  const account = { handle: 'sample.clipper', profile_url: profile };
  const longAccount = { handle: 'a-very-long-account-name_that.fills_all-sixty.characters-1234', profile_url: profile };
  const round = (part: Partial<Round>): Round => ({ at, side: 'agency', decision: 'approve', reason_code: null, reason_label_ar: null, reason_label_en: null, note: null, by_name: t('personA'), by_system: false, ...part });
  const rounds: Round[] = [
    round({ side: 'brand', decision: 'reject', reason_code: 'R1', reason_label_ar: t('reasonNoA'), reason_label_en: t('reasonNoA'), note: t('noteB'), by_name: t('personB') }),
    round({ at: '2026-12-20T14:05:00Z', decision: 'request_changes', reason_code: 'F1', reason_label_ar: t('reasonFixA'), reason_label_en: t('reasonFixA'), note: t('noteA') }),
    round({ at: '2026-12-22T14:05:00Z', side: 'system', decision: 'reject', reason_code: 'R6', reason_label_ar: 'R6', reason_label_en: 'R6', note: 'R6', by_name: null, by_system: true }),
  ];

  return (
    <>
      <div className="flex max-w-[70ch] flex-col gap-2">
        <div>
          <DemoChip />
        </div>
        <h2 className="t-h2">{t('title')}</h2>
        <p className="text-body text-muted">{t('lead')}</p>
      </div>

      <Card title={t('chips')}>
        <div className="grid gap-5 md:grid-cols-2">
          <Labelled label={t('chipsClip')}>
            {clipStatuses.map((status) => (
              <ClipStatusChip key={status} status={status} />
            ))}
          </Labelled>
          <Labelled label={t('chipsAccount')}>
            {accountStates.map((state) => (
              <AccountStateChip key={state} state={state} />
            ))}
          </Labelled>
          <Labelled label={t('chipsOpinion')}>
            {[...opinionDecisions, null].map((opinion) => (
              <OpinionChip key={opinion ?? 'none'} opinion={opinion} />
            ))}
          </Labelled>
          <Labelled label={t('chipsOther')}>
            <ResubmittedChip />
          </Labelled>
        </div>
      </Card>

      <Card title={t('row')}>
        <ul aria-label={t('rowList')} className="flex flex-col">
          <ClipRow
            platform="tiktok"
            url={url}
            title={<Handle handle="sample.clipper" />}
            meta={
              <>
                <LocalText ar={t('campaign')} en={t('campaign')} locale={locale} /> · <WaitedSince since={from(-50)} locale={locale} />
              </>
            }
            chips={<ClipStatusChip status="submitted" />}
            actions={
              <Link href="/dev/components" className={buttonClass('secondary')}>
                {t('open')}
              </Link>
            }
          />
          <ClipRow
            platform="youtube"
            url="https://example.com/shorts/an-address-without-a-single-space-that-does-not-fit-on-a-phone-0000000000"
            title={<LocalText ar={t('longCampaign')} en={t('longCampaign')} locale={locale} />}
            meta={<Handle handle={longAccount.handle} />}
            chips={
              <>
                <ClipStatusChip status="in_review" />
                <ResubmittedChip />
                <OpinionChip opinion="reject" />
              </>
            }
            actions={
              <Link href="/dev/components" className={buttonClass('secondary')}>
                {t('open')}
              </Link>
            }
          />
          <ClipRow platform="x" url={url} title={<Handle handle="sample.clipper" />} meta={<TimeLeft until={from(47)} locale={locale} />} chips={<ClipStatusChip status="needs_changes" />} />
        </ul>
      </Card>

      <Card title={t('dialog')} lead={t('dialogLead')}>
        <DemoDecisionDialogs />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('rounds')}>
          <ClipRounds rounds={rounds} audience="agency" locale={locale} empty={t('roundsNone')} />
        </Card>
        <Card title={t('roundsClipper')}>
          <ClipRounds rounds={rounds.filter(({ side }) => side !== 'brand').map((each) => ({ ...each, by_name: null }))} audience="clipper" locale={locale} empty={t('roundsNone')} />
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('facts')}>
          <ClipFacts
            clip={{ ...clip, platform: 'snapchat', resubmitted_at: '2026-12-21T07:15:00Z', resubmission_count: 2 }}
            campaign={{ title_ar: t('longCampaign'), title_en: t('longCampaign') }}
            account={longAccount}
            campaignHref="/dev/components"
            locale={locale}
          />
        </Card>
        <Card title={t('factsPlain')}>
          <ClipFacts clip={clip} campaign={{ title_ar: t('campaign'), title_en: t('campaign') }} account={account} locale={locale} />
        </Card>
        <Card title={t('links')}>
          <Labelled label={t('linkClip')}>
            <ClipLink url={url} platform="instagram" />
          </Labelled>
          <Labelled label={t('linkOdd')}>
            <ClipLink url="example.com/video/7" platform="instagram" />
          </Labelled>
          <Labelled label={t('handlePlain')}>
            <Handle handle="sample.clipper" />
          </Labelled>
          <Labelled label={t('handleProfile')}>
            <Handle handle="sample.clipper" profileUrl={profile} />
          </Labelled>
        </Card>
        <Card title={t('time')}>
          <DefinitionList
            items={[
              { label: t('timeDays'), value: <TimeLeft until={from(24 * 3 + 1)} locale={locale} /> },
              { label: t('timeHours'), value: <TimeLeft until={from(2.5)} locale={locale} /> },
              { label: t('timePassed'), value: <TimeLeft until={at} locale={locale} /> },
              { label: t('timeWaited'), value: <WaitedSince since={from(-0.5)} locale={locale} /> },
            ]}
          />
        </Card>
        <Card title={t('counts')}>
          <ClipCountsList counts={{ total: 1_324, waiting: 1_240, needs_changes: 2, approved: 63, rejected: 0, awaiting_opinion: 19 }} items={['awaiting_opinion', 'waiting', 'needs_changes', 'approved', 'rejected']} />
        </Card>
        <Card title={t('instructions')}>
          <ClipInstructions
            instructions={{ campaign_id: 'demo', version: 1, body_ar: t('bodyAr'), body_en: null, requirements: { hashtags: [t('tag')], disclosure: true }, change_note: null, published_at: at }}
            locale={locale}
          />
          <Labelled label={t('roundsEmpty')}>
            <ClipRounds rounds={[]} audience="clipper" locale={locale} empty={t('roundsNone')} />
          </Labelled>
        </Card>
      </div>
    </>
  );
}
