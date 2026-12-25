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
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { isUuid, pageParam } from '@/lib/validation/campaigns';
import { clipShowParam } from '@/lib/validation/clips';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { ClipColumnNames, ClipLine } from '@/components/clipper-clips/clip-line';
import { ClipMore } from '@/components/clipper-clips/clip-more';
import { RowFold, RowFoldButton, RowFoldPanel } from '@/components/clipper-clips/row-fold';
import { CampaignLine } from '@/components/clips/campaign-line';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'clips' }, ({ t }) => t('clipperClips.list.title'));

/** The clipper's own clips, newest first, and what each one waits for. Somebody on hold still reads theirs. */
export default async function ClipperClipsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/clips');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('clipperClips.list');
  if (standing === 'applied') {
    const applicant = await myClipperApplication(context.user_id);
    return (
      <PanelShell context={context} panel="clipper" current="clips">
        <PageHeader title={t('title')} />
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
  const { total = 0 } = counts ?? {};
  const choices = approved && total === 0 ? await submitChoices() : null;
  const ts = await getTranslations('clips.show');
  const tl = await getTranslations('clipperClips.line');

  // The first thing still missing before a clip can be submitted.
  const first = choices?.accounts.length === 0 ? 'accounts' : choices?.campaigns.length === 0 ? 'campaigns' : 'submit';
  const firstHref = { accounts: '/clipper/accounts', campaigns: '/clipper/campaigns', submit: '/clipper/clips/submit' }[first];
  const howMany = (name: (typeof clipShows)[number]) => (counts ? (name === 'all' ? counts.total : counts[name]) : undefined);

  return (
    <PanelShell context={context} panel="clipper" current="clips">
      <PageHeader
        title={t('title')}
        action={
          approved && total > 0 ? (
            <Link href="/clipper/clips/submit" className={buttonClass()}>
              <Icon name="plus" className="size-[18px]" />
              {t('submit')}
            </Link>
          ) : undefined
        }
      />
      {approved ? null : <StandingNotice kind={standingKindOf(standing, null)} reason={profile?.suspension_reason} />}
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
            options={clipShows.map((value) => ({ value: value === 'all' ? undefined : value, label: ts(value), count: howMany(value) }))}
          />
          {campaign ? <CampaignLine name={campaign} allHref="/clipper/clips" locale={locale} /> : null}
          {clips.rows.length > 0 ? (
            <div className={`${surfaceClass} min-w-0`}>
              <ClipColumnNames />
              <ul aria-label={t('title')} className="flex min-w-0 flex-col divide-y divide-line-soft px-4 md:px-5">
                {clips.rows.map((clip) => (
                  <li key={clip.clip_id}>
                    <RowFold>
                      <ClipLine
                        clip={clip}
                        result={figures.get(clip.clip_id)}
                        size="md"
                        locale={locale}
                        end={<RowFoldButton label={tl('open', { campaign: (locale === 'en' && clip.campaign_title_en) || clip.campaign_title_ar, date: formatDate(clip.submitted_at, locale) })} />}
                      />
                      <RowFoldPanel>
                        <ClipMore clip={clip} locale={locale} />
                      </RowFoldPanel>
                    </RowFold>
                  </li>
                ))}
              </ul>
            </div>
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
