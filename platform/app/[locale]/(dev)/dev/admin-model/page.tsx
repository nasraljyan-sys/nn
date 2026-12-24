import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { demoDailyViews } from '@/lib/demo';
import { formatAmount, formatCount } from '@/lib/money';
import { allSections } from '@/lib/panel/nav';
import { BudgetBar } from '@/components/ui/budget-bar';
import { buttonClass } from '@/components/ui/button';
import { Card, StatCard } from '@/components/ui/card';
import { DemoChip, SimulatedChip } from '@/components/ui/chips';
import { ClipColumns } from '@/components/ui/clip-columns';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { DataTable } from '@/components/ui/data-table';
import { LanguageSwitch } from '@/components/ui/language-switch';
import { SourcedNumber } from '@/components/ui/sourced-number';
import { Stage } from '@/components/ui/stage';
import { StatusChip } from '@/components/ui/status-chip';
import { Link } from '@/lib/i18n/navigation';
import { DemoReviewActions } from '@/components/dev/review-actions';
import { PageHeader, PanelFrame, PanelNavList } from '@/components/panel/panel-shell';

/**
 * The model of the agency's dashboard, shown to the owner before the real one is built
 * (design system §9, roadmap module 3): the same system at a higher density — a smaller
 * stage, more tables. Every figure is invented and labelled so; no button carries
 * anything out.
 */
export default async function AdminModelPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('adminModel');
  const tg = await getTranslations('gallery');
  const tc = await getTranslations('common');
  const ts = await getTranslations('status');
  const tp = await getTranslations('platforms');

  const queue = [
    {
      handle: 'rayan.clips',
      platform: tp('tiktok'),
      campaign: t('camp1'),
      waiting: t('h19'),
      views: 16_000,
      source: 'manual',
      read: t('readYesterday'),
    },
    {
      handle: 'noura.cuts',
      platform: tp('instagram'),
      campaign: t('camp1'),
      waiting: t('h11'),
      views: 8_400,
      source: 'platform',
      read: t('readAgo'),
    },
    {
      handle: 'clipsby.f',
      platform: tp('tiktok'),
      campaign: t('camp2'),
      waiting: t('h6'),
      views: 3_150,
      source: 'platform',
      read: t('readAgo'),
    },
    {
      handle: 'majed.edits',
      platform: tp('youtube'),
      campaign: t('camp3'),
      waiting: t('h2'),
      views: 920,
      source: 'manual',
      read: t('readAgo'),
    },
  ] as const;
  const campaigns = [
    {
      name: t('camp1'),
      client: t('client1'),
      spent: 642_000,
      reserved: 86_000,
      budget: 1_000_000,
      views: 1_284_000,
      tone: 'ok',
      status: ts('active'),
    },
    {
      name: t('camp2'),
      client: t('client2'),
      spent: 1_380_000,
      reserved: 95_000,
      budget: 1_500_000,
      views: 3_450_000,
      tone: 'ok',
      status: ts('active'),
    },
    {
      name: t('camp3'),
      client: t('client3'),
      spent: 96_000,
      reserved: 24_000,
      budget: 800_000,
      views: 147_700,
      tone: 'ok',
      status: ts('active'),
    },
    {
      name: t('camp4'),
      client: t('client1'),
      spent: 310_000,
      reserved: 0,
      budget: 600_000,
      views: 620_000,
      tone: 'wait',
      status: ts('paused'),
    },
  ] as const;
  const withdrawals = [
    {
      handle: 'rayan.clips',
      amount: 124_050,
      state: t('wPrepared'),
      tone: 'info',
    },
    { handle: 'noura.cuts', amount: 86_000, state: t('wNew'), tone: 'wait' },
    { handle: 'clipsby.f', amount: 52_500, state: t('wNew'), tone: 'wait' },
  ] as const;

  return (
    <PanelFrame
      panel="admin"
      items={allSections('admin')}
      current=""
      waiting={{ review: 23, clippers: 7, flags: 2, withdrawals: 5 }}
      homeHref="/dev/admin-model"
      person={{ name: t('person'), role: t('personRole'), href: '/dev/components' }}
      after={(dark) => (
        <div className={`flex flex-col gap-2 border-t px-3 pt-3 ${dark ? 'border-surface/12' : 'border-line-soft'}`}>
          <p className={`text-micro ${dark ? 'text-blue-300' : 'text-muted'}`}>{t('navNote')}</p>
          <Link href="/dev/components" className={buttonClass('secondary')}>
            {tg('title')}
          </Link>
        </div>
      )}
    >
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} chip={<DemoChip />} />

      <Stage
        compact
        titleAs="h2"
        title={t('stageTitle')}
        aside={
          <ClipColumns
           
            title={t('daily')}
            unit={t('dailyUnit')}
            tableHeaders={{ item: tc('chart.item'), value: tc('chart.value') }}
            columns={demoDailyViews.map((value, index) => ({
              label: tc('chart.day', { n: index + 1 }),
              value,
              display: String(value),
            }))}
          />
        }
      >
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="num t-stat-xl">23</span>
          <span className="text-body text-muted">{t('stageUnit')}</span>
        </p>
        <p className="text-small text-muted">{t('stageOldest')}</p>
      </Stage>

      <div className="grid grid-cols-2 gap-4 desk:grid-cols-4">
        <StatCard label={t('sActive')} value="4" note={t('sActiveNote')} />
        <StatCard label={t('sApplications')} value="7" note={t('sApplicationsNote')} />
        <StatCard label={t('sFlags')} value="2" note={t('sFlagsNote')} />
        <StatCard label={t('sWithdrawals')} value="5" note={t('sWithdrawalsNote')} chip={<SimulatedChip />} />
      </div>

      <Card title={t('queue')} lead={t('queueLead')}>
        <DataTable
          caption={t('queue')}
          rows={[...queue]}
          rowKey={(row) => row.handle}
          columns={[
            {
              key: 'clip',
              header: t('qClip'),
              cell: (row) => (
                <span className="flex items-center gap-3">
                  <ClipThumb label={tg('thumbLabel')} size="sm" />
                  <span className="flex flex-col text-start">
                    <bdi dir="ltr" className="font-semibold">
                      @{row.handle}
                    </bdi>
                    <span className="text-label text-muted">{row.platform}</span>
                  </span>
                </span>
              ),
            },
            {
              key: 'campaign',
              header: t('qCampaign'),
              cell: (row) => row.campaign,
            },
            {
              key: 'waiting',
              header: t('qWaiting'),
              cell: (row) => <span className="whitespace-nowrap">{row.waiting}</span>,
            },
            {
              key: 'views',
              header: t('qViews'),
              cell: (row) => <SourcedNumber value={formatCount(row.views)} source={row.source} sourceLabel={tc(`source.${row.source}`)} readAt={row.read} />,
            },
            {
              key: 'decision',
              header: t('qDecision'),
              cell: (row, view) => (
                <span className="flex flex-wrap justify-end gap-2 md:justify-start">
                  <DemoReviewActions id={`${view}-${row.handle}`} handle={row.handle} allowEdit={false} />
                </span>
              ),
            },
          ]}
        />
      </Card>

      <Card title={t('campaigns')}>
        <DataTable
          caption={t('campaigns')}
          rows={[...campaigns]}
          rowKey={(row) => row.name}
          columns={[
            {
              key: 'campaign',
              header: t('cCampaign'),
              cell: (row) => (
                <span className="flex flex-col text-start">
                  <span className="font-semibold">{row.name}</span>
                  <span className="text-label text-muted">{row.client}</span>
                </span>
              ),
            },
            {
              key: 'budget',
              header: t('cBudget'),
              cell: (row) => (
                <span className="flex w-full min-w-[8.5rem] flex-col gap-1.5 md:min-w-[11rem]">
                  <span className="text-small flex flex-wrap items-baseline gap-x-1.5">
                    <span className="num font-bold">{formatAmount(row.spent)}</span>
                    <span className="text-muted">{tc('of')}</span>
                    <span className="num">{formatAmount(row.budget)}</span>
                    <span className="text-muted">{tc('currency')}</span>
                  </span>
                  <BudgetBar
                    compact
                    spent={row.spent}
                    reserved={row.reserved}
                    total={row.budget}
                    currency={tc('currency')}
                    labels={{
                      spent: tc('budget.spent'),
                      reserved: tc('budget.reserved'),
                      remaining: tc('budget.remaining'),
                    }}
                  />
                </span>
              ),
            },
            {
              key: 'views',
              header: t('cViews'),
              numeric: true,
              cell: (row) => <span className="num font-bold">{formatCount(row.views)}</span>,
            },
            {
              key: 'status',
              header: t('cStatus'),
              cell: (row) => <StatusChip tone={row.tone}>{row.status}</StatusChip>,
            },
          ]}
        />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('withdrawals')} lead={t('withdrawalsLead')} action={<SimulatedChip />}>
          <ul className="flex flex-col">
            {withdrawals.map((row) => (
              <li key={row.handle} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-soft py-3 last:border-0">
                <bdi dir="ltr" className="text-body font-semibold">
                  @{row.handle}
                </bdi>
                <span className="flex flex-wrap items-center gap-3">
                  <StatusChip tone={row.tone}>{row.state}</StatusChip>
                  <span className="whitespace-nowrap">
                    <span className="num font-bold">{formatAmount(row.amount)}</span> <span className="text-small text-muted">{tc('currency')}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t('audit')} lead={t('auditLead')}>
          <ul className="flex flex-col">
            {([1, 2, 3] as const).map((n) => (
              <li key={n} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line-soft py-3 last:border-0">
                <span className="text-body">{t(`a${n}`)}</span>
                <span className="text-label text-muted">{t(`t${n}`)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </PanelFrame>
  );
}
