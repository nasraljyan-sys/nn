import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipperCampaigns } from '@/lib/campaigns/data';
import { myClips } from '@/lib/clips/data';
import { myWithdrawals } from '@/lib/finance/data';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { clipperOverview, clipperRewards } from '@/lib/results/data';
import { rewardShows } from '@/lib/results/vocabulary';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { exampleTermsOf, sumOf } from '@/components/clipper-campaigns/reward-example';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { Amount } from '@/components/campaigns/amount';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { TotalViews } from '@/components/results/figures';
import { EarnedBar, EarnedFigure } from '@/components/rewards/earned-bar';
import { RequestLog } from '@/components/rewards/request-log';
import { RewardColumnNames, RewardLine } from '@/components/rewards/reward-line';
import { WithdrawPanel } from '@/components/rewards/withdraw-panel';
import { openRequestOf } from '@/components/rewards/withdraw-state';
import { buttonClass } from '@/components/ui/button';
import { Card, surfaceClass } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'earnings' }, ({ t }) => t('results.earnings.title'));

/** The clipper's wallet: what they earned and where each part of it stands, asking for it, and every reward behind it. Somebody on hold still reads theirs. */
export default async function EarningsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/earnings');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('results.earnings');
  const show = choiceParam(query('show') ?? undefined, rewardShows) ?? 'all';
  const shown = show === 'all' ? undefined : show;
  const page = pageParam(query('page') ?? undefined);
  if (standing === 'applied') {
    const applicant = await myClipperApplication(context.user_id);
    return (
      <PanelShell context={context} panel="clipper" current="earnings">
        <PageHeader title={t('title')} />
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} />
      </PanelShell>
    );
  }

  const [overview, rewards, wallet, clips, campaigns] = await Promise.all([clipperOverview(), clipperRewards({ show, page }), myWithdrawals(), myClips({ show: 'all', page: 1 }), clipperCampaigns({ page: 1 })]);
  if (!overview || !wallet) throw new Error('the wallet did not answer a clipper');
  const th = await getTranslations('results.home');
  const tw = await getTranslations('clipperWithdrawals');
  const { is_simulated: simulated } = overview;
  const parts = [
    { kind: 'available', halalas: overview.available },
    { kind: 'pending', halalas: overview.pending },
    { kind: 'withdrawing', halalas: overview.withdrawing },
    { kind: 'paid', halalas: wallet.paid },
  ] as const;
  const notes = {
    available: undefined,
    pending: overview.pending > 0 && overview.next_release_at !== null ? t('pendingNote', { date: formatDate(overview.next_release_at, locale) }) : undefined,
    withdrawing: undefined,
    paid: overview.paid_month > 0 ? t.rich('paidMonth', { amount: () => <Amount key="month" halalas={overview.paid_month} locale={locale} /> }) : undefined,
  };
  const open = openRequestOf(wallet);
  const past = wallet.items.filter((item) => item !== open).slice(0, 3);
  const below = 'desk:max-[85rem]:col-span-2';
  const nothing = rewards.rows.length === 0 && shown === undefined && page === 1;

  // The log does not say what a thousand views paid: the campaign's own page does, for the clips and campaigns on their first pages.
  const campaignOf = new Map(clips.rows.map((clip) => [clip.clip_id, clip.campaign_id]));
  const termsOf = new Map(campaigns.rows.map((campaign) => [campaign.id, exampleTermsOf(campaign)]));
  const sums = rewards.rows.map(({ clip_id, amount, figure }) => {
    if (figure === null) return null;
    const earlier = rewards.rows.flatMap((other) => (other.clip_id === clip_id && other.figure !== null && other.figure.views < figure.views ? [other.figure.views] : []));
    return sumOf(amount, figure.views, earlier.length > 0 ? Math.max(...earlier) : null, termsOf.get(campaignOf.get(clip_id) ?? '') ?? null);
  });

  return (
    <PanelShell context={context} panel="clipper" current="earnings">
      <PageHeader title={t('title')} />
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_340px] min-[85rem]:grid-rows-[auto_1fr]">
        <section className={`${surfaceClass} flex flex-col justify-between gap-5 p-4 md:p-6`}>
          <div className="flex flex-col gap-1.5">
            <h2 className="t-h4">{th('total')}</h2>
            <p>
              <Amount halalas={parts.reduce((sum, { halalas }) => sum + halalas, 0)} simulated={simulated} size="stage" locale={locale} />
            </p>
          </div>
          <EarnedBar parts={[...parts]} />
          <dl className="grid gap-x-5 max-md:divide-y max-md:divide-line-soft md:grid-cols-4">
            {parts.map(({ kind, halalas }) => (
              <EarnedFigure
                key={kind}
                kind={kind}
                label={t(kind)}
                note={notes[kind]}
                className="max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-4 max-md:py-2.5 max-md:first:pt-0 max-md:last:pb-0"
              >
                <Amount halalas={halalas} locale={locale} />
              </EarnedFigure>
            ))}
          </dl>
          <div className="grid gap-x-8 gap-y-3 border-t border-line-soft pt-4 md:grid-cols-2">
            <dl className="text-label flex flex-col gap-1.5 text-muted">
              <div>
                <dt className="inline">{t('reserved')}</dt>{' '}
                <dd className="inline">
                  <span className="font-semibold text-ink">
                    <Amount halalas={overview.reserved} locale={locale} />
                  </span>{' '}
                  · {t('reservedNote')}
                </dd>
              </div>
              {overview.reversed > 0 ? (
                <div>
                  <dt className="inline">{t('reversed')}</dt>{' '}
                  <dd className="inline">
                    <span className="font-semibold text-ink">
                      <Amount halalas={overview.reversed} locale={locale} />
                    </span>{' '}
                    · {t('reversedNote')}
                  </dd>
                </div>
              ) : null}
            </dl>
            <div className="min-w-0">
              <TotalViews total={overview.views} locale={locale} />
            </div>
          </div>
        </section>

        {/* One column beside both cards where the log keeps its columns on one line. Narrower than that the
            log takes the whole width, and the earlier requests stand under the total. */}
        <div className="flex min-w-0 flex-col gap-4 md:gap-5 desk:max-[85rem]:contents min-[85rem]:row-span-2">
          <Card className="desk:max-[85rem]:col-start-2 desk:max-[85rem]:row-span-3 desk:max-[85rem]:row-start-1 desk:max-[85rem]:self-start" title={tw(open ? 'open.title' : 'request.title')} action={simulated && !open ? <SimulatedChip /> : undefined}>
            <WithdrawPanel mine={wallet} withMethod locale={locale} />
            <p className="text-label text-muted">
              {tw('rule')} {simulated ? tw('simulated') : null}
            </p>
          </Card>
          {past.length > 0 ? (
            <Card className="desk:max-[85rem]:col-start-1" title={tw('past')} action={wallet.is_simulated ? <SimulatedChip /> : undefined}>
              <RequestLog items={past} label={tw('past')} brief locale={locale} />
            </Card>
          ) : null}
          <Link href="/clipper/withdrawals" className="text-small inline-flex min-h-11 items-center gap-1 self-start rounded-control px-2 font-semibold text-blue-700 hover:bg-blue-100 desk:max-[85rem]:col-start-1 desk:max-[85rem]:justify-self-start">
            {t('toWithdrawals')}
            <Icon name="arrow" flip className="size-4" />
          </Link>
        </div>

        {nothing ? (
          <div className={below}>
            <EmptyState icon="wallet" title={t('empty')} body={t('emptyBody')} />
          </div>
        ) : (
          <section className={`${surfaceClass} ${below} flex flex-col self-start`}>
            <div className="flex flex-col gap-2 p-4 pb-2 md:px-5">
              <h2 className="t-h4">{t('log')}</h2>
              <FilterLinks
                label={t('filter')}
                pathname="/clipper/earnings"
                param="show"
                current={shown}
                options={rewardShows.map((value) => ({ value: value === 'all' ? undefined : value, label: t(`show.${value}`) }))}
              />
            </div>
            {rewards.rows.length > 0 ? (
              <>
                <RewardColumnNames />
                <ul aria-label={t('log')} className="flex min-w-0 flex-col divide-y divide-line-soft px-4 md:px-5">
                  {rewards.rows.map((reward, index) => (
                    <RewardLine key={reward.hold_id} reward={reward} sum={sums[index] ?? null} locale={locale} />
                  ))}
                </ul>
              </>
            ) : (
              <div className="flex flex-col items-start gap-3 border-t border-line-soft p-4 md:p-5">
                <p className="text-body">
                  <span className="font-semibold">{t('none')}.</span> <span className="text-muted">{t('noneBody')}</span>
                </p>
                <Link href="/clipper/earnings" className={buttonClass('secondary')}>
                  {t('showAll')}
                </Link>
              </div>
            )}
            {rewards.hasPrevious || rewards.hasNext ? (
              <div className="border-t border-line-soft p-4 md:px-5">
                <Pager pathname="/clipper/earnings" query={{ show: shown }} page={page} hasPrevious={rewards.hasPrevious} hasNext={rewards.hasNext} />
              </div>
            ) : null}
          </section>
        )}
      </div>
    </PanelShell>
  );
}
