import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { demoCampaign, demoDailyViews } from '@/lib/demo';
import { formatAmount, formatCount } from '@/lib/money';
import { isUuid } from '@/lib/validation/campaigns';
import { PercentBar } from '@/components/campaigns/percent-bar';
import { Alert } from '@/components/ui/alert';
import { BudgetBar } from '@/components/ui/budget-bar';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, StatCard } from '@/components/ui/card';
import { DemoChip, SimulatedChip } from '@/components/ui/chips';
import { ClipColumns } from '@/components/ui/clip-columns';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { AmountField, Check, Field, FileField, SelectField, TextAreaField } from '@/components/ui/field';
import { Icon, iconNames } from '@/components/ui/icon';
import { LanguageSwitch } from '@/components/ui/language-switch';
import { Logo } from '@/components/ui/logo';
import { ReviewRow } from '@/components/ui/review-row';
import { SkeletonCard, SkeletonStat } from '@/components/ui/skeleton';
import { SourcedNumber } from '@/components/ui/sourced-number';
import { Stage } from '@/components/ui/stage';
import { StatusChip } from '@/components/ui/status-chip';
import { Tabs } from '@/components/ui/tabs';
import { CampaignGallery } from '@/components/dev/campaign-gallery';
import { ClipGallery } from '@/components/dev/clip-gallery';
import { RewardGallery } from '@/components/dev/reward-gallery';
import { LayoutGallery } from '@/components/dev/layout-gallery';
import { DemoConfirm, ToastButton } from '@/components/dev/demo-pieces';
import { DemoReviewActions } from '@/components/dev/review-actions';

/** Every component of design system §4, in all its states, in both languages. */
export default async function ComponentGalleryPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const campaign = query('campaign');
  const t = await getTranslations('gallery');
  const tc = await getTranslations('common');
  const ts = await getTranslations('status');
  const tm = await getTranslations('adminModel');
  const budget = { spent: tc('budget.spent'), reserved: tc('budget.reserved'), remaining: tc('budget.remaining') };
  const clips = [
    { id: 'a', name: t('clipA'), meta: t('metaA'), tone: 'ok', status: ts('accepted'), views: 212_400, reward: 75_000 },
    { id: 'b', name: t('clipB'), meta: t('metaB'), tone: 'wait', status: ts('review'), views: 16_000, reward: 8_000 },
    { id: 'c', name: t('clipC'), meta: t('metaC'), tone: 'no', status: ts('rejected'), views: 0, reward: 0 },
  ] as const;

  return (
    <div className="gutter mx-auto flex w-full max-w-[1280px] flex-col gap-10 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="rounded-control">
          <Logo label={tc('brand')} />
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dev/admin-model" className={buttonClass('secondary')}>
            {tm('title')}
          </Link>
          <LanguageSwitch />
        </div>
      </header>

      <main id="main" className="flex flex-col gap-10">
        <div className="flex max-w-[70ch] flex-col gap-3">
          <h1 className="t-h1">{t('title')}</h1>
          <p className="text-body text-muted">{t('lead')}</p>
        </div>

        <Stage title={t('stageTitle')} titleAs="h2" eyebrow={<DemoChip />}>
          <p className="text-body max-w-[60ch] text-muted">{t('stageLead')}</p>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="num t-stat-xl">{formatCount(demoCampaign.approvedViews)}</span>
            <span className="text-body text-muted">{t('statViews')}</span>
          </p>
          <div>
            <Button>{t('stageAction')}</Button>
          </div>
        </Stage>

        <Stage tone="ink" title={t('stageInkTitle')} titleAs="h2" eyebrow={<DemoChip />}>
          <p className="text-body max-w-[60ch] text-blue-on">{t('stageInkLead')}</p>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="num t-stat-xl">{formatCount(demoCampaign.approvedViews)}</span>
            <span className="text-body text-blue-on">{t('statViews')}</span>
          </p>
          <BudgetBar tone="on-stage" spent={demoCampaign.spent} reserved={demoCampaign.reserved} total={demoCampaign.budget} currency={tc('currency')} labels={budget} />
          <PercentBar tone="on-stage" label={t('campaigns.barLabel')} percent={62} valueText={t('campaigns.barValue')} emptyText={t('campaigns.barEmpty')} />
          <div>
            <Button variant="on-stage">{t('stageAction')}</Button>
          </div>
        </Stage>

        <Card title={t('buttons')}>
          <div className="flex flex-wrap items-center gap-3">
            <Button>{t('primary')}</Button>
            <Button variant="secondary">{t('secondary')}</Button>
            <Button variant="text">{t('text')}</Button>
            <Button variant="danger">{t('danger')}</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled>{t('disabled')}</Button>
            <Button variant="secondary" disabled>
              {t('disabled')}
            </Button>
            <Button loading loadingLabel={t('loadingBtn')}>
              {t('primary')}
            </Button>
            <Button variant="secondary" loading loadingLabel={t('loadingBtn')}>
              {t('secondary')}
            </Button>
          </div>
        </Card>

        <Card title={t('chips')}>
          <div className="flex flex-wrap gap-2">
            <StatusChip tone="ok">{ts('accepted')}</StatusChip>
            <StatusChip tone="wait">{ts('review')}</StatusChip>
            <StatusChip tone="no">{ts('rejected')}</StatusChip>
            <StatusChip tone="info">{ts('active')}</StatusChip>
            <StatusChip tone="mute">{ts('draft')}</StatusChip>
          </div>
        </Card>

        <Card title={t('env')} lead={t('envLead')}>
          <div className="flex flex-wrap gap-2">
            <DemoChip />
            <SimulatedChip />
          </div>
        </Card>

        <Card title={t('fields')}>
          <div className="grid gap-5 md:grid-cols-2">
            <Field name="g_text" label={t('fText')} hint={t('fTextHint')} />
            <Field name="g_error" type="email" label={t('fError')} defaultValue="name@" error={t('fErrorMsg')} />
            <Field name="g_number" type="number" label={t('fNumber')} defaultValue="1000" min={0} />
            <AmountField name="g_amount" label={t('fAmount')} currency={tc('currency')} defaultValue="1,240.50" />
            <Field name="g_url" type="url" label={t('fUrl')} placeholder="https://" optionalLabel={tc('optional')} />
            <SelectField name="g_select" label={t('fSelect')} placeholder={t('fChoose')} options={[{ value: 'a', label: t('tab1') }, { value: 'b', label: t('tab2') }]} />
            <Field name="g_date" type="date" label={t('fDate')} defaultValue="2026-12-22" />
            <FileField name="g_file" label={t('fFile')} hint={t('fFileHint')} />
            <TextAreaField name="g_area" label={t('fArea')} rows={3} />
            <Field name="g_disabled" label={t('fDisabled')} defaultValue={t('disabled')} disabled />
          </div>
          <Check name="g_check" label={t('fCheck')} hint={t('fCheckHint')} />
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          <Card title={t('cardTitle')} action={<Button variant="text">{t('cardAction')}</Button>}>
            <p className="text-body text-muted">{t('cardBody')}</p>
          </Card>
          <StatCard label={t('statLabel')} value={formatAmount(124_050)} unit={tc('currency')} note={t('statNote')} chip={<SimulatedChip />} />
          <StatCard label={t('statViews')} value={formatCount(1_284_000)} />
        </div>

        <Card title={t('table')} lead={t('tableLead')}>
          <DataTable
            caption={t('tableCaption')}
            rows={[...clips]}
            rowKey={(row) => row.id}
            columns={[
              {
                key: 'clip',
                header: t('colClip'),
                cell: (row) => (
                  <span className="flex items-center gap-3">
                    <ClipThumb label={t('thumbLabel')} size="sm" />
                    <span className="flex flex-col text-start">
                      <span className="font-semibold">{row.name}</span>
                      <span className="text-label text-muted">{row.meta}</span>
                    </span>
                  </span>
                ),
              },
              { key: 'status', header: t('colStatus'), cell: (row) => <StatusChip tone={row.tone}>{row.status}</StatusChip> },
              { key: 'views', header: t('colViews'), numeric: true, cell: (row) => <span className="num font-bold">{formatCount(row.views)}</span> },
              {
                key: 'reward',
                header: t('colReward'),
                numeric: true,
                cell: (row) => (
                  <span className="whitespace-nowrap">
                    <span className="num font-bold">{formatAmount(row.reward)}</span> <span className="text-muted">{tc('currency')}</span>
                  </span>
                ),
              },
            ]}
          />
        </Card>

        <Card title={t('tabs')}>
          <Tabs
            label={t('tabsLabel')}
            items={(['tab1', 'tab2', 'tab3'] as const).map((key) => ({
              id: key,
              label: t(key),
              content: <p className="text-body text-muted">{t('tabBody', { name: t(key) })}</p>,
            }))}
          />
          <Tabs
            variant="toggle"
            label={t('toggleLabel')}
            items={(['toggle1', 'toggle2'] as const).map((key) => ({
              id: key,
              label: t(key),
              content: <p className="text-body text-muted">{t('tabBody', { name: t(key) })}</p>,
            }))}
          />
        </Card>

        <Card title={t('dialogs')}>
          <div className="flex flex-wrap gap-3">
            <DemoConfirm trigger={t('dlgOpen')} title={t('dlgTitle')} confirm={t('dlgConfirm')} cancel={tc('cancel')} doneMessage={t('dlgDemo')}>
              <p>{t('dlgBody')}</p>
            </DemoConfirm>
            <DemoConfirm trigger={t('dlgDangerOpen')} triggerVariant="danger" tone="danger" title={t('dlgDangerTitle')} confirm={t('dlgDangerConfirm')} cancel={tc('cancel')} doneMessage={t('dlgDemo')}>
              <p>{t('dlgDangerBody')}</p>
            </DemoConfirm>
          </div>
        </Card>

        <Card title={t('toasts')}>
          <div className="flex flex-wrap gap-3">
            <ToastButton tone="ok" message={t('toastOkMsg')}>
              {t('toastOk')}
            </ToastButton>
            <ToastButton tone="no" message={t('toastNoMsg')}>
              {t('toastNo')}
            </ToastButton>
            <ToastButton tone="info" message={t('toastInfoMsg')}>
              {t('toastInfo')}
            </ToastButton>
          </div>
          <div className="flex flex-col gap-2">
            <Alert tone="ok">{t('toastOkMsg')}</Alert>
            <Alert tone="info">{t('toastInfoMsg')}</Alert>
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 className="t-h3">{t('empty')}</h2>
            <EmptyState level={3} icon="clip" title={t('emptyTitle')} body={t('emptyBody')} action={<Button>{t('emptyAction')}</Button>} />
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="t-h3">{t('skeleton')}</h2>
            <SkeletonStat label={t('skeletonStat')} />
            <SkeletonCard label={t('skeletonLabel')} rows={2} />
          </div>
        </div>

        <Card title={t('columns')} lead={t('columnsOnSurface')}>
          <ClipColumns
            title={t('columnsTitle')}
            unit={t('columnsUnit')}
            showLabels
            tableHeaders={{ item: tc('chart.item'), value: tc('chart.value') }}
            columns={demoDailyViews.map((value, index) => ({
              label: String(index + 1),
              value,
              display: String(value),
              highlight: value === Math.max(...demoDailyViews),
            }))}
          />
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <Card title={t('budget')}>
            <BudgetBar spent={demoCampaign.spent} reserved={demoCampaign.reserved} total={demoCampaign.budget} currency={tc('currency')} labels={budget} />
          </Card>
          <Card title={t('sourced')}>
            <div className="flex flex-wrap gap-8">
              <SourcedNumber size="lg" value={formatCount(61_200)} unit={t('viewsUnit')} source="platform" sourceLabel={tc('source.platform')} readAt={t('ago')} />
              <SourcedNumber size="lg" value={formatCount(16_000)} unit={t('viewsUnit')} source="manual" sourceLabel={tc('source.manual')} readAt={t('yesterday')} />
            </div>
          </Card>
        </div>

        <Card title={t('review')}>
          <ul aria-label={t('reviewList')} className="flex flex-col">
            {(['rayan.clips', 'noura.cuts'] as const).map((handle) => (
              <ReviewRow
                key={handle}
                thumbLabel={t('thumbLabel')}
                title={<bdi dir="ltr">@{handle}</bdi>}
                meta={t('metaB')}
                status={<StatusChip tone="wait">{ts('review')}</StatusChip>}
                actions={<DemoReviewActions id={handle} handle={handle} />}
              />
            ))}
          </ul>
        </Card>

        <Card title={t('icons')} lead={t('iconsLead')}>
          <ul className="flex flex-wrap gap-2 text-muted">
            {iconNames.map((name) => (
              <li key={name} className="flex size-11 items-center justify-center rounded-control border border-line" title={name}>
                <Icon name={name} />
              </li>
            ))}
          </ul>
        </Card>

        <LayoutGallery />
        <CampaignGallery locale={locale} campaignId={isUuid(campaign) ? campaign : null} />

        <ClipGallery locale={locale} />
        <RewardGallery />
      </main>
    </div>
  );
}
