import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { clipperFile } from '@/lib/administration/data';
import { auditActions, auditKeyOf, type AuditAction } from '@/lib/administration/vocabulary';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { formatDate, formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { StandingActions } from '@/components/admin-clipper/standing-actions';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Amount } from '@/components/campaigns/amount';
import { BackLink } from '@/components/campaigns/back-link';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip, ClipperStatusChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { Handle } from '@/components/clips/handle';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { TotalViews } from '@/components/results/figures';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'clippers' }, async ({ params }) =>
  isUuid(params.id) ? ((await clipperFile(params.id))?.clipper.display_name ?? null) : null,
);

const isKnown = (action: string): action is AuditAction => (auditActions as readonly string[]).includes(action);

/** One clipper as the agency knows them: who they are, what they published and earned, and their standing. */
export default async function ClipperFilePage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const context = await requireAgency(`/admin/clippers/${params.id}`, ['community', 'campaign_manager']);
  if (!isUuid(params.id)) notFound();
  const file = await clipperFile(params.id);
  if (!file) notFound();
  const { clipper, money, clips, flags } = file;
  const t = await getTranslations('adminClipper');
  const ta = await getTranslations('adminAudit.actions');
  const tr = await getTranslations('rewards');
  const tpl = await getTranslations('platforms');
  const reviews = agencyHas(context, ['reviewer', 'campaign_manager']);
  const none = <span className="text-muted">{t('notGiven')}</span>;
  const place = [clipper.country, clipper.city].filter((part) => part?.trim()).join(' · ');
  const person: Definition[] = [
    { label: t('person.fullName'), value: <bdi>{clipper.full_name}</bdi> },
    { label: t('person.email'), value: <bdi dir="ltr">{clipper.email}</bdi> },
    { label: t('person.phone'), value: clipper.phone ? <bdi dir="ltr">{clipper.phone}</bdi> : none },
    { label: t('person.place'), value: place ? <bdi>{place}</bdi> : none },
    { label: t('person.since'), value: formatDate(clipper.created_at, locale) },
    {
      label: t('person.approved'),
      value: clipper.approved_at ? formatDate(clipper.approved_at, locale) : none,
      note: clipper.approved_by_name ? t('person.by', { name: clipper.approved_by_name }) : undefined,
    },
  ];
  if (clipper.bio?.trim()) person.push({ label: t('person.bio'), value: <bdi className="whitespace-pre-line">{clipper.bio}</bdi>, wide: true });
  const figures = (['total', 'approved', 'waiting', 'rejected', 'suspended', 'reversed'] as const).map((name) => ({
    label: t(`clips.${name}`),
    value: <span className="num font-bold">{formatCount(clips[name])}</span>,
  }));

  return (
    <PanelShell context={context} panel="admin" current="clippers">
      <PageHeader eyebrow={t('eyebrow')} title={<bdi>{clipper.display_name}</bdi>} chip={<ClipperStatusChip status={clipper.status} />} action={<BackLink href="/admin/clippers" label={t('back')} />} />
      <Stage compact titleAs="h2" title={t('stage.title')}>
        <p>
          <Amount halalas={money.available} simulated={money.is_simulated} size="stage" locale={locale} />
        </p>
        <p className="text-body flex flex-wrap gap-x-6 gap-y-1 text-blue-on">
          <span>
            {t('stage.pending')} <Amount halalas={money.pending} locale={locale} />
          </span>
          <span>
            {t('stage.paid')} <Amount halalas={money.paid} locale={locale} />
          </span>
        </p>
      </Stage>
      {clipper.reason?.trim() ? (
        <Card title={t(clipper.status === 'banned' ? 'banReason' : 'suspendReason')}>
          <p className="text-body [overflow-wrap:anywhere] whitespace-pre-line">
            <bdi>{clipper.reason}</bdi>
          </p>
        </Card>
      ) : null}
      <Card title={t('person.title')}>
        <DefinitionList columns={2} items={person} />
      </Card>
      <Card title={t('work.title')}>
        <TotalViews total={file.views} locale={locale} size="lg" />
        <DefinitionList columns={2} items={figures} />
        {flags ? (
          <p className="text-small text-muted">{t('work.flags', { open: formatCount(flags.open), confirmed: formatCount(flags.confirmed) })}</p>
        ) : null}
      </Card>
      <Card title={t('accounts.title')}>
        {file.accounts.length > 0 ? (
          <ul className="flex min-w-0 flex-col gap-3">
            {file.accounts.map((account) => (
              <li key={account.id} className="text-body flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{tpl(account.platform)}</span>
                <Handle handle={account.handle} profileUrl={account.profile_url} />
                <StatusChip tone={account.verified ? 'ok' : 'wait'}>{t(account.verified ? 'accounts.verified' : 'accounts.unverified')}</StatusChip>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted">{t('accounts.none')}</p>
        )}
      </Card>
      <Card title={t('campaigns.title')}>
        <DataTable
          caption={t('campaigns.title')}
          rows={file.campaigns}
          rowKey={(row) => row.id}
          tableFrom="desk"
          empty={<p className="text-body text-muted">{t('campaigns.none')}</p>}
          columns={[
            {
              key: 'campaign',
              header: t('campaigns.campaign'),
              cell: (row) =>
                context.agency_roles.some((role) => role === 'agency_owner' || role === 'campaign_manager') ? (
                  <Link href={`/admin/campaigns/${row.id}`} className={textLinkClass}>
                    <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />
                  </Link>
                ) : (
                  <span className="font-semibold">
                    <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />
                  </span>
                ),
            },
            { key: 'status', header: t('campaigns.status'), cell: (row) => <CampaignStatusChip status={row.status} /> },
            { key: 'participation', header: t('campaigns.participation'), cell: (row) => <ParticipantChip status={row.participation} /> },
            { key: 'joined', header: t('campaigns.joined'), cell: (row) => <span className="whitespace-nowrap">{formatDate(row.joined_at, locale)}</span> },
            { key: 'clips', header: t('campaigns.clips'), numeric: true, cell: (row) => <span className="num font-bold">{formatCount(row.clips)}</span> },
          ]}
        />
      </Card>
      <Card title={t('recent.title')}>
        <DataTable
          caption={t('recent.title')}
          rows={file.recent}
          rowKey={(row) => row.id}
          empty={<p className="text-body text-muted">{t('recent.none')}</p>}
          columns={[
            {
              key: 'campaign',
              header: t('campaigns.campaign'),
              cell: (row) => {
                const name = <LocalText ar={row.campaign_title_ar} en={row.campaign_title_en} locale={locale} />;
                return reviews ? (
                  <Link href={`/admin/review/${row.id}`} className={textLinkClass}>
                    {name}
                  </Link>
                ) : (
                  name
                );
              },
            },
            { key: 'platform', header: t('recent.platform'), cell: (row) => tpl(row.platform) },
            { key: 'status', header: t('recent.status'), cell: (row) => <ClipStatusChip status={row.status} /> },
            { key: 'at', header: t('recent.at'), cell: (row) => <span className="whitespace-nowrap">{formatDate(row.submitted_at, locale)}</span> },
          ]}
        />
      </Card>
      <StandingActions file={file} />
      <Card title={t('history.title')}>
        {file.history.length > 0 ? (
          <ol className="flex min-w-0 flex-col gap-4">
            {file.history.map((entry) => (
              <li key={`${entry.at}${entry.action}`} className="flex min-w-0 flex-col gap-0.5">
                <span className="text-body font-semibold">{isKnown(entry.action) ? ta(auditKeyOf(entry.action)) : <bdi dir="ltr">{entry.action}</bdi>}</span>
                <span className="text-label text-muted">
                  <bdi>{entry.actor_name ?? tr('system')}</bdi> · <time dateTime={entry.at}>{formatDateTime(entry.at, locale)}</time>
                </span>
                {entry.note?.trim() ? (
                  <span className="text-small [overflow-wrap:anywhere] whitespace-pre-line">
                    <bdi>{entry.note}</bdi>
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-body text-muted">{t('history.none')}</p>
        )}
      </Card>
    </PanelShell>
  );
}
