import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { clipAudience } from '@/lib/audience/data';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipperCampaign, uploadRules } from '@/lib/campaigns/data';
import { clipDetail, clipTitle } from '@/lib/clips/data';
import { clipperClipView } from '@/lib/clips/offers';
import { clipResults } from '@/lib/results/data';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { Link } from '@/lib/i18n/navigation';
import { isUuid } from '@/lib/validation/campaigns';
import { MyAppeal } from '@/components/appeals/my-appeal';
import { AudienceCard } from '@/components/audience/audience-card';
import { AsRows } from '@/components/clipper-campaigns/as-rows';
import { exampleTermsOf } from '@/components/clipper-campaigns/reward-example';
import { ClipHead } from '@/components/clipper-clips/clip-head';
import { ReadingsCard } from '@/components/clipper-clips/readings-card';
import { ResubmitForm } from '@/components/clipper-clips/resubmit-form';
import { ClipFacts } from '@/components/clips/clip-facts';
import { ClipInstructions } from '@/components/clips/clip-instructions';
import { ClipRounds } from '@/components/clips/clip-rounds';
import { TimeLeft } from '@/components/clips/time-left';
import { BackLink } from '@/components/campaigns/back-link';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { PanelShell } from '@/components/panel/panel-shell';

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
  const joined = await clipperCampaign(campaign.id);
  const view = clipperClipView(detail, new Date());
  // Before a clip is accepted there is nothing to count; after a reversal the figures still say what was.
  const earned = view === 'approved' || view === 'suspended' || view === 'reversed' || results.readings.length > 0;
  const asked = rounds.findLast((round) => round.decision === 'request_changes');
  const t = await getTranslations('clipperClips.page');
  const tr = await getTranslations('results.clip');
  return (
    <PanelShell context={context} panel="clipper" current="clips">
      <div className="-my-2 sm:-ms-4">
        <BackLink href="/clipper/clips" label={t('back')} />
      </div>
      <DoneAlert done={query('done')} messages={{ submitted: t('done.submitted') }} />
      <ClipHead detail={detail} view={view} results={results} earned={earned} terms={joined?.kind === 'visible' ? exampleTermsOf(joined.campaign) : null} locale={locale} />
      <div className="grid min-w-0 items-start gap-4 md:gap-5 desk:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          {view === 'fix' ? (
            <section id="fix" className="scroll-mt-24">
              <Card title={t('fix.title')} lead={t('fix.lead')}>
                {asked ? (
                  <div className="text-body flex flex-col gap-1 rounded-control bg-wait-bg px-4 py-3">
                    {asked.reason_label_ar !== null ? (
                      <p className="font-semibold">
                        <LocalText ar={asked.reason_label_ar} en={asked.reason_label_en} locale={locale} />
                      </p>
                    ) : null}
                    {asked.note?.trim() ? <FreeText text={asked.note} /> : null}
                    {clip.fix_deadline !== null ? (
                      <p className="text-small mt-1 font-semibold text-wait-fg">
                        <TimeLeft until={clip.fix_deadline} locale={locale} />
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {detail.can_resubmit ? <ResubmitForm clipId={clip.id} /> : <p className="text-body text-muted">{t('fix.onHold')}</p>}
              </Card>
            </section>
          ) : null}
          <AudienceCard side="clipper" clipId={id} audience={audience} rules={rules} locale={locale} />
          <Card title={t('rounds.title')}>
            <ClipRounds rounds={rounds} audience="clipper" locale={locale} empty={t('rounds.empty')} />
          </Card>
          <MyAppeal clipId={clip.id} results={results} locale={locale} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          <ReadingsCard results={results} locale={locale} />
          <Card title={t('clip')}>
            <AsRows>
              <ClipFacts clip={clip} campaign={campaign} account={account} campaignHref={`/clipper/campaigns/${campaign.id}`} locale={locale} />
            </AsRows>
            <ClipInstructions instructions={detail.instructions} locale={locale} />
          </Card>
          {results.reward.held + results.reward.released + results.reward.reversed > 0 ? (
            <Link href="/clipper/earnings" className="text-small inline-flex min-h-11 items-center gap-1.5 self-start px-1 font-semibold text-blue-700 underline-offset-4 hover:underline">
              {tr('toEarnings')}
              <Icon name="arrow" flip className="size-4" />
            </Link>
          ) : null}
        </div>
      </div>
    </PanelShell>
  );
}
