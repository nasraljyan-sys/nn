import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { clipAudience } from '@/lib/audience/data';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { uploadRules } from '@/lib/campaigns/data';
import { clipDetail, clipTitle } from '@/lib/clips/data';
import { clipperClipView } from '@/lib/clips/offers';
import { clipResults } from '@/lib/results/data';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { MyAppeal } from '@/components/appeals/my-appeal';
import { AudienceCard } from '@/components/audience/audience-card';
import { ClipStage } from '@/components/clipper-clips/clip-stage';
import { ResubmitForm } from '@/components/clipper-clips/resubmit-form';
import { ClipFacts } from '@/components/clips/clip-facts';
import { ClipInstructions } from '@/components/clips/clip-instructions';
import { ClipLink } from '@/components/clips/clip-link';
import { ClipRounds } from '@/components/clips/clip-rounds';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { TimeLeft } from '@/components/clips/time-left';
import { BackLink } from '@/components/campaigns/back-link';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { ClipResultsCard } from '@/components/results/clip-results-card';
import { Card } from '@/components/ui/card';
import { DemoChip } from '@/components/ui/chips';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'clipper', section: 'clips' }, async ({ locale, params }) => namedIn(locale, isUuid(params.id) ? await clipTitle(params.id) : null));

/**
 * One clip for the clipper who submitted it: where it stands, what to fix and by when, and
 * what was decided and why. Never who decided, and nothing of what the client said.
 */
export default async function ClipperClipPage(props: PageProps<{ id: string }>) {
  const { locale, params, query } = await pageStart(props);
  const id = params.id;
  const context = await requireClipper(`/clipper/clips/${id}`);
  if (!isUuid(id)) notFound();
  const [detail, results, audience, rules] = await Promise.all([clipDetail(id), clipResults(id), clipAudience(id), uploadRules()]);
  if (detail?.audience !== 'clipper' || !results) notFound();
  const { clip, campaign, account, rounds } = detail;
  const view = clipperClipView(detail, new Date());
  // Before a clip is accepted there is nothing to count; after a reversal the figures still say what was.
  const earned = view === 'approved' || view === 'suspended' || view === 'reversed' || results.readings.length > 0;
  const asked = rounds.findLast((round) => round.decision === 'request_changes');
  const t = await getTranslations('clipperClips.page');
  const tp = await getTranslations('platforms');

  return (
    <PanelShell context={context} panel="clipper" current="clips">
      <PageHeader
        eyebrow={<LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />}
        title={t('title', { platform: tp(clip.platform) })}
        chip={
          <>
            <ClipStatusChip status={clip.status} />
            {clip.is_demo ? <DemoChip /> : null}
          </>
        }
        action={<BackLink href="/clipper/clips" label={t('back')} />}
      />
      <DoneAlert done={query('done')} messages={{ submitted: t('done.submitted') }} />
      <ClipStage detail={detail} view={view} canAppeal={results.can_appeal} locale={locale} />
      {view === 'fix' ? (
        <section id="fix" className="scroll-mt-24">
          <Card title={t('fix.title')} lead={t('fix.lead')}>
            {asked ? (
              <div className="text-body flex flex-col gap-2">
                {asked.reason_label_ar !== null ? (
                  <p className="font-semibold">
                    <LocalText ar={asked.reason_label_ar} en={asked.reason_label_en} locale={locale} />
                  </p>
                ) : null}
                {asked.note?.trim() ? <FreeText text={asked.note} /> : null}
              </div>
            ) : null}
            {clip.fix_deadline !== null ? (
              <p className="text-small font-semibold">
                <TimeLeft until={clip.fix_deadline} locale={locale} />
              </p>
            ) : null}
            {detail.can_resubmit ? <ResubmitForm clipId={clip.id} /> : <p className="text-body text-muted">{t('fix.onHold')}</p>}
          </Card>
        </section>
      ) : null}
      <AudienceCard side="clipper" clipId={id} audience={audience} rules={rules} locale={locale} />
      {earned ? <ClipResultsCard results={results} locale={locale} /> : null}
      <Card title={t('clip')}>
        <ClipLink url={clip.url} platform={clip.platform} />
        <ClipFacts clip={clip} campaign={campaign} account={account} campaignHref={`/clipper/campaigns/${campaign.id}`} locale={locale} />
      </Card>
      <Card title={t('rounds.title')}>
        <ClipRounds rounds={rounds} audience="clipper" locale={locale} empty={t('rounds.empty')} />
      </Card>
      <MyAppeal clipId={clip.id} results={results} locale={locale} />
      <Card title={t('instructions')}>
        <ClipInstructions instructions={detail.instructions} locale={locale} />
      </Card>
    </PanelShell>
  );
}
