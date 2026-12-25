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
import { FactRows, type FactRow } from '@/components/admin-ops/rows';
import { StandingActions } from '@/components/admin-clipper/standing-actions';
import { Amount } from '@/components/campaigns/amount';
import { BackLink } from '@/components/campaigns/back-link';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip, ClipperStatusChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { Handle } from '@/components/clips/handle';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { TotalViews } from '@/components/results/figures';
import { Card, surfaceClass } from '@/components/ui/card';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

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
  const dates: FactRow[] = [
    { label: t('person.since'), value: formatDate(clipper.created_at, locale) },
    {
      label: t('person.approved'),
      value: clipper.approved_at ? (
        <>
          {formatDate(clipper.approved_at, locale)}
          {clipper.approved_by_name ? <span className="text-micro block font-normal text-muted">{t('person.by', { name: clipper.approved_by_name })}</span> : null}
        </>
      ) : (
        none
      ),
    },
  ];
  const person: FactRow[] = [
    { label: t('person.fullName'), value: <bdi>{clipper.full_name}</bdi> },
    { label: t('person.email'), value: <bdi dir="ltr">{clipper.email}</bdi> },
    { label: t('person.phone'), value: clipper.phone ? <bdi dir="ltr">{clipper.phone}</bdi> : none },
    { label: t('person.place'), value: place ? <bdi>{place}</bdi> : none },
    ...dates,
  ];
  const stood = (['total', 'approved', 'waiting', 'rejected', 'suspended', 'reversed'] as const).map((name) => ({ name, count: clips[name] }));
  const opens = agencyHas(context, ['campaign_manager']);

  return (
    <PanelShell context={context} panel="admin" current="clippers">
      <PageHeader title={<bdi>{clipper.display_name}</bdi>} chip={<ClipperStatusChip status={clipper.status} />} action={<BackLink href="/admin/clippers" label={t('back')} />} />
      {clipper.reason?.trim() ? (
        <div className={`text-small rounded-control px-4 py-3 ${clipper.status === 'banned' ? 'bg-no-bg text-no-fg' : 'bg-wait-bg text-wait-fg'}`}>
          <h2 className="font-bold">{t(clipper.status === 'banned' ? 'banReason' : 'suspendReason')}</h2>
          <p className="[overflow-wrap:anywhere] whitespace-pre-line">
            <bdi>{clipper.reason}</bdi>
          </p>
        </div>
      ) : null}

      {/* What they brought and what they earned, before anything else. */}
      <div className={`grid min-w-0 desk:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] ${surfaceClass}`}>
        <section aria-labelledby="work-title" className="flex min-w-0 flex-col gap-3 p-4 md:p-5">
          <h2 id="work-title" className="t-h4">
            {t('work.title')}
          </h2>
          <TotalViews total={file.views} locale={locale} size="lg" />
          <dl className="grid grid-cols-3 gap-y-3 border-t border-line-soft pt-3 sm:grid-cols-6">
            {stood.map(({ name, count }) => (
              <div key={name} className="flex min-w-0 flex-col-reverse justify-end gap-0.5 pe-3">
                <dt className="text-micro text-muted">{t(`clips.${name}`)}</dt>
                <dd className={`text-[19px] leading-tight font-extrabold ${count === 0 ? 'text-muted' : ''}`}>
                  <span className="num">{formatCount(count)}</span>
                </dd>
              </div>
            ))}
          </dl>
          {flags ? <p className={`text-small ${flags.open > 0 ? 'font-semibold text-no-fg' : 'text-muted'}`}>{t('work.flags', { open: formatCount(flags.open), confirmed: formatCount(flags.confirmed) })}</p> : null}
        </section>
        <section aria-labelledby="money-title" className="flex min-w-0 flex-col gap-3 border-t border-line-soft p-4 md:p-5 desk:border-s desk:border-t-0">
          <h2 id="money-title" className="t-h4">
            {t('money.title')}
          </h2>
          <div className="flex flex-col">
            <p className="text-micro text-muted">{t('money.available')}</p>
            <p>
              <Amount halalas={money.available} simulated={money.is_simulated} size="key" locale={locale} />
            </p>
          </div>
          <FactRows
            className="border-t border-line-soft pt-3"
            items={[
              { label: t('money.pending'), value: <Amount halalas={money.pending} locale={locale} /> },
              { label: t('money.paid'), value: <Amount halalas={money.paid} locale={locale} /> },
            ]}
          />
        </section>
      </div>

      <div className="grid min-w-0 items-start gap-4 desk:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-labelledby="recent-title" className={surfaceClass}>
            <h2 id="recent-title" className="t-h4 px-4 py-3.5 md:px-5">
              {t('recent.title')}
            </h2>
            {file.recent.length > 0 ? (
              <ul className="flex flex-col divide-y divide-line-soft border-t border-line-soft">
                {file.recent.map((row) => {
                  const name = <LocalText ar={row.campaign_title_ar} en={row.campaign_title_en} locale={locale} />;
                  return (
                    <li key={row.id} className={`relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 md:px-5 ${reviews ? 'transition-colors duration-100 hover:bg-paper' : ''}`}>
                      <ClipThumb label={tpl(row.platform)} platform={row.platform} seed={row.id} size="sm" />
                      <div className="flex min-w-0 flex-col">
                        {reviews ? (
                          <Link href={`/admin/review/${row.id}`} className="text-small font-semibold underline-offset-4 [overflow-wrap:anywhere] after:absolute after:inset-0 hover:underline">
                            {name}
                          </Link>
                        ) : (
                          <span className="text-small font-semibold [overflow-wrap:anywhere]">{name}</span>
                        )}
                        <span className="text-micro text-muted">
                          {t('recent.at')} {formatDate(row.submitted_at, locale)}
                        </span>
                      </div>
                      <ClipStatusChip status={row.status} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-small border-t border-line-soft px-4 py-4 text-muted md:px-5">{t('recent.none')}</p>
            )}
          </section>
          <section aria-labelledby="campaigns-title" className={surfaceClass}>
            <h2 id="campaigns-title" className="t-h4 px-4 py-3.5 md:px-5">
              {t('campaigns.title')}
            </h2>
            {file.campaigns.length > 0 ? (
              <ul className="flex flex-col divide-y divide-line-soft border-t border-line-soft">
                {file.campaigns.map((row) => {
                  const name = <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />;
                  return (
                    <li
                      key={row.id}
                      className={`relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 md:grid-cols-[minmax(0,1fr)_7rem_6rem_5.5rem] md:px-5 ${opens ? 'transition-colors duration-100 hover:bg-paper' : ''}`}
                    >
                      <div className="flex min-w-0 flex-col">
                        {opens ? (
                          <Link href={`/admin/campaigns/${row.id}`} className="text-small font-semibold underline-offset-4 [overflow-wrap:anywhere] after:absolute after:inset-0 hover:underline">
                            {name}
                          </Link>
                        ) : (
                          <span className="text-small font-semibold [overflow-wrap:anywhere]">{name}</span>
                        )}
                        <span className="text-micro text-muted">
                          {t('campaigns.joined')} {formatDate(row.joined_at, locale)}
                        </span>
                      </div>
                      <span>
                        <CampaignStatusChip status={row.status} />
                      </span>
                      <span>
                        <ParticipantChip status={row.participation} />
                      </span>
                      <span className="text-label text-end text-muted">{t('campaigns.count', { count: row.clips })}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-small border-t border-line-soft px-4 py-4 text-muted md:px-5">{t('campaigns.none')}</p>
            )}
          </section>
          <Card title={t('history.title')}>
            {file.history.length > 0 ? (
              <ol className="-my-1 flex min-w-0 flex-col divide-y divide-line-soft">
                {file.history.map((entry) => (
                  <li key={`${entry.at}${entry.action}`} className="flex min-w-0 flex-col gap-0.5 py-2.5">
                    <span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4">
                      <span className="text-small font-semibold">{isKnown(entry.action) ? ta(auditKeyOf(entry.action)) : <bdi dir="ltr">{entry.action}</bdi>}</span>
                      <span className="text-micro text-muted">
                        <bdi>{entry.actor_name ?? tr('system')}</bdi> · <time dateTime={entry.at}>{formatDateTime(entry.at, locale)}</time>
                      </span>
                    </span>
                    {entry.note?.trim() ? (
                      <span className="text-small [overflow-wrap:anywhere] whitespace-pre-line text-muted">
                        <bdi>{entry.note}</bdi>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-small text-muted">{t('history.none')}</p>
            )}
          </Card>
        </div>
        <div className="grid min-w-0 content-start items-start gap-4 md:max-desk:grid-cols-2">
          <Card title={t('person.title')}>
            <FactRows items={person} />
            {clipper.bio?.trim() ? (
              <div className="flex flex-col gap-0.5 border-t border-line-soft pt-3">
                <h3 className="text-small font-normal text-muted">{t('person.bio')}</h3>
                <p className="text-small [overflow-wrap:anywhere] whitespace-pre-line">
                  <bdi>{clipper.bio}</bdi>
                </p>
              </div>
            ) : null}
          </Card>
          <div className="flex min-w-0 flex-col gap-4">
            <Card title={t('accounts.title')}>
              {file.accounts.length > 0 ? (
                <ul className="-my-1 flex min-w-0 flex-col divide-y divide-line-soft">
                  {file.accounts.map((account) => (
                    <li key={account.id} className="text-small flex min-w-0 items-center gap-x-2.5 py-2">
                      <PlatformIcon platform={account.platform} className="size-4.5 shrink-0 text-muted" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <Handle handle={account.handle} profileUrl={account.profile_url} />
                        <span className="text-micro text-muted">{tpl(account.platform)}</span>
                      </span>
                      <StatusChip tone={account.verified ? 'ok' : 'wait'}>{t(account.verified ? 'accounts.verified' : 'accounts.unverified')}</StatusChip>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-small text-muted">{t('accounts.none')}</p>
              )}
            </Card>
            <StandingActions file={file} />
          </div>
        </div>
      </div>
    </PanelShell>
  );
}
