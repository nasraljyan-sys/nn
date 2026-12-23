import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { clipperOverview, clipperRewards } from '@/lib/results/data';
import { rewardShows } from '@/lib/results/vocabulary';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { TotalViews } from '@/components/results/figures';
import { RewardRow } from '@/components/results/reward-row';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'earnings' }, ({ t }) => t('results.earnings.title'));

/** The clipper's money: what is available, what waits and until when, and every reward behind it. Somebody on hold still reads theirs. */
export default async function EarningsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/earnings');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('results.earnings');
  const tp = await getTranslations('panel');
  const show = choiceParam(query('show') ?? undefined, rewardShows) ?? 'all';
  const shown = show === 'all' ? undefined : show;
  const page = pageParam(query('page') ?? undefined);
  if (standing === 'applied') {
    const applicant = await myClipperApplication(context.user_id);
    return (
      <PanelShell context={context} panel="clipper" current="earnings">
        <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} />
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} />
      </PanelShell>
    );
  }

  const [overview, rewards] = await Promise.all([clipperOverview(), clipperRewards({ show, page })]);
  if (!overview) throw new Error('clipper_overview() did not answer a clipper');
  const { is_simulated: simulated } = overview;
  const amount = (halalas: number) => <Amount halalas={halalas} simulated={simulated && halalas > 0} locale={locale} />;
  const balances: Definition[] = [
    { label: t('pending'), value: amount(overview.pending), note: overview.next_release_at !== null ? t('pendingNote', { date: formatDate(overview.next_release_at, locale) }) : undefined },
    { label: t('reserved'), value: amount(overview.reserved), note: t('reservedNote') },
  ];
  if (overview.withdrawing > 0) balances.push({ label: t('withdrawing'), value: amount(overview.withdrawing) });
  if (overview.paid_month > 0) balances.push({ label: t('paidMonth'), value: amount(overview.paid_month) });
  if (overview.reversed > 0) balances.push({ label: t('reversed'), value: amount(overview.reversed), note: t('reversedNote') });
  const nothing = rewards.rows.length === 0 && shown === undefined && page === 1;

  return (
    <PanelShell context={context} panel="clipper" current="earnings">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('available')}>
        <p>
          <Amount halalas={overview.available} simulated={simulated} size="stage" locale={locale} />
        </p>
        {simulated ? <p className="text-body max-w-[60ch] text-blue-on">{t('stageNote')}</p> : null}
        <div>
          <Link href="/clipper/withdrawals" className={buttonClass('on-stage')}>
            {t('withdraw')}
          </Link>
        </div>
      </Stage>
      <Card title={t('balances')}>
        <DefinitionList columns={2} items={[...balances, { label: t('views'), value: <TotalViews total={overview.views} locale={locale} />, wide: true }]} />
      </Card>
      {nothing ? (
        <EmptyState icon="wallet" title={t('empty')} body={t('emptyBody')} />
      ) : (
        <Card title={t('log')}>
          <FilterLinks
            label={t('filter')}
            pathname="/clipper/earnings"
            param="show"
            current={shown}
            options={rewardShows.map((value) => ({ value: value === 'all' ? undefined : value, label: t(`show.${value}`) }))}
          />
          {rewards.rows.length > 0 ? (
            <ul aria-label={t('log')} className="flex min-w-0 flex-col">
              {rewards.rows.map((reward) => (
                <RewardRow key={reward.hold_id} reward={reward} locale={locale} />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="wallet"
              title={t('none')}
              body={t('noneBody')}
              action={
                <Link href="/clipper/earnings" className={buttonClass('secondary')}>
                  {t('showAll')}
                </Link>
              }
            />
          )}
          <Pager pathname="/clipper/earnings" query={{ show: shown }} page={page} hasPrevious={rewards.hasPrevious} hasNext={rewards.hasNext} />
        </Card>
      )}
    </PanelShell>
  );
}
