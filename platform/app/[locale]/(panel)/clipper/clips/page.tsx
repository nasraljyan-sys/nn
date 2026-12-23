import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipperCampaignName } from '@/lib/campaigns/data';
import { myClipperProfile } from '@/lib/campaigns/people-data';
import { clipCounts, myClips, submitChoices } from '@/lib/clips/data';
import { clipShows } from '@/lib/clips/vocabulary';
import { formatDate } from '@/lib/format';
import { clipFigures } from '@/lib/results/data';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { isUuid, pageParam } from '@/lib/validation/campaigns';
import { clipShowParam } from '@/lib/validation/clips';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { CampaignLine } from '@/components/clips/campaign-line';
import { ClipRow } from '@/components/clips/clip-row';
import { Handle } from '@/components/clips/handle';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { TimeLeft } from '@/components/clips/time-left';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { ClipOutcome } from '@/components/results/clip-outcome';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'clips' }, ({ t }) => t('clipperClips.list.title'));

/** The clipper's own clips, newest first, and what each one waits for. Somebody on hold still reads theirs. */
export default async function ClipperClipsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/clips');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('clipperClips.list');
  const tp = await getTranslations('panel');
  if (standing === 'applied') {
    const applicant = await myClipperApplication(context.user_id);
    return (
      <PanelShell context={context} panel="clipper" current="clips">
        <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} />
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} />
      </PanelShell>
    );
  }

  const approved = standing === 'approved';
  const asked = clipShowParam(query('show') ?? undefined, clipShows);
  const show = asked === 'all' ? undefined : asked;
  const wanted = query('campaign');
  const campaignId = wanted && isUuid(wanted) ? wanted : undefined;
  const page = pageParam(query('page') ?? undefined);
  const [clips, counts, campaign, profile] = await Promise.all([
    myClips({ show: show ?? 'all', campaignId, page }),
    clipCounts({ side: 'clipper', campaignId }),
    campaignId ? clipperCampaignName(campaignId) : null,
    standing === 'suspended' ? myClipperProfile() : null,
  ]);
  const figures = await clipFigures('clipper', clips.rows);
  const { total = 0, needs_changes: fixes = 0, waiting = 0, approved: accepted = 0 } = counts ?? {};
  const choices = approved && total === 0 ? await submitChoices() : null;
  const ts = await getTranslations('clips.show');

  const stage = fixes > 0 ? 'fix' : waiting > 0 ? 'waiting' : total > 0 ? 'accepted' : 'none';
  const figure = { fix: fixes, waiting, accepted, none: 0 }[stage];
  // The first thing still missing before a clip can be submitted.
  const first = choices?.accounts.length === 0 ? 'accounts' : choices?.campaigns.length === 0 ? 'campaigns' : 'submit';
  const firstHref = { accounts: '/clipper/accounts', campaigns: '/clipper/campaigns', submit: '/clipper/clips/submit' }[first];

  return (
    <PanelShell context={context} panel="clipper" current="clips">
      <PageHeader
        eyebrow={tp('clipper.eyebrow')}
        title={t('title')}
        lead={approved ? t('lead') : undefined}
        action={
          approved && total > 0 ? (
            <Link href="/clipper/clips/submit" className={buttonClass()}>
              <Icon name="plus" />
              {t('submit')}
            </Link>
          ) : undefined
        }
      />
      {approved ? (
        <Stage compact titleAs="h2" title={t(`stage.${stage}`, { count: figure, shown: formatCount(figure) })}>
          <p className="text-body max-w-[60ch] text-blue-on">{t(`stage.${stage}Lead`)}</p>
        </Stage>
      ) : (
        <StandingNotice kind={standingKindOf(standing, null)} reason={profile?.suspension_reason} />
      )}
      {total === 0 && campaignId === undefined ? (
        approved ? (
          <EmptyState
            icon="clip"
            title={t('empty.title')}
            body={t(`empty.${first}`)}
            action={
              <Link href={firstHref} className={buttonClass()}>
                {t(`empty.${first}Action`)}
              </Link>
            }
          />
        ) : null
      ) : (
        <>
          <FilterLinks
            label={t('filter')}
            pathname="/clipper/clips"
            param="show"
            current={show}
            keep={{ campaign: campaignId }}
            options={clipShows.map((value) => ({ value: value === 'all' ? undefined : value, label: ts(value) }))}
          />
          {campaign ? <CampaignLine name={campaign} allHref="/clipper/clips" locale={locale} /> : null}
          {clips.rows.length > 0 ? (
            <Card>
              <ul aria-label={t('title')} className="flex min-w-0 flex-col">
                {clips.rows.map((clip) => (
                  <ClipRow
                    key={clip.clip_id}
                    platform={clip.platform}
                    url={clip.url}
                    title={
                      <Link href={`/clipper/clips/${clip.clip_id}`} className="-my-3 inline-block max-w-full py-3 text-blue-700 underline-offset-4 hover:underline">
                        <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
                      </Link>
                    }
                    meta={
                      <>
                        <Handle handle={clip.handle} /> · {t('submittedOn', { date: formatDate(clip.submitted_at, locale) })}
                        {clip.status === 'needs_changes' && clip.fix_deadline !== null ? (
                          <>
                            {' · '}
                            <TimeLeft until={clip.fix_deadline} locale={locale} />
                          </>
                        ) : null}
                      </>
                    }
                    chips={<ClipOutcome status={<ClipStatusChip status={clip.status} />} result={figures.get(clip.clip_id)} locale={locale} />}
                  />
                ))}
              </ul>
            </Card>
          ) : (
            <EmptyState
              icon="clip"
              title={t('empty.noneTitle')}
              body={t('empty.noneBody')}
              action={
                <Link href="/clipper/clips" className={buttonClass('secondary')}>
                  {t('empty.showAll')}
                </Link>
              }
            />
          )}
          <Pager pathname="/clipper/clips" query={{ show, campaign: campaignId }} page={page} hasPrevious={clips.hasPrevious} hasNext={clips.hasNext} />
        </>
      )}
    </PanelShell>
  );
}
