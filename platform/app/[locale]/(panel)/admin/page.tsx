import { getTranslations } from 'next-intl/server';
import { operations } from '@/lib/administration/data';
import { queueNames, queues } from '@/lib/administration/vocabulary';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { upkeep } from '@/lib/campaigns/upkeep';
import { formatDate, formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { BudgetBar } from '@/components/ui/budget-bar';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ClipColumns } from '@/components/ui/clip-columns';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: '' }, ({ t }) => t('panel.admin.home.title'));

/** The operations room: what waits for this person's role, how clips came in, and the campaigns that run now. */
export default async function AdminHomePage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin');
  await upkeep();
  const room = await operations();
  const t = await getTranslations('panel');
  const to = await getTranslations('adminHome');
  const tr = await getTranslations('roles');
  const all = room?.queues ?? [];
  const mine = queueNames.flatMap((name) => all.find((queue) => queue.queue === name) ?? []);
  const waiting = mine.reduce((sum, queue) => sum + queue.count, 0);
  const oldest = mine.reduce<string | null>((first, queue) => (queue.count > 0 && queue.since !== null && (first === null || new Date(queue.since) < new Date(first)) ? queue.since : first), null);
  const daily = room?.daily ?? null;
  const running = room?.running ?? null;

  return (
    <PanelShell context={context} panel="admin" current="">
      <PageHeader eyebrow={t('admin.eyebrow')} title={t('admin.home.title')} />
      <Stage
        compact
        titleAs="h2"
        title={t('greeting', { name: context.full_name ?? '' })}
        aside={
          daily && daily.some((day) => day.clips > 0) ? (
            <ClipColumns
              tone="on-stage"
              title={to('daily.title')}
              unit={to('daily.unit')}
              columns={daily.map((day) => ({ label: formatDate(day.day, locale), value: day.clips, display: formatCount(day.clips) }))}
              tableHeaders={{ item: to('daily.day'), value: to('daily.clips') }}
            />
          ) : undefined
        }
      >
        <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
          {context.agency_roles.map((role) => (
            <li key={role}>
              <StatusChip tone="info">{tr(role)}</StatusChip>
            </li>
          ))}
        </ul>
        {waiting > 0 ? (
          <>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="num t-stat-xl">{formatCount(waiting)}</span>
              <span className="text-body text-blue-on">{to('waiting', { count: waiting })}</span>
            </p>
            {oldest ? <p className="text-body text-blue-on">{to('oldest', { when: formatDateTime(oldest, locale) })}</p> : null}
          </>
        ) : (
          <p className="text-body max-w-[60ch] text-blue-on">{to('nothing')}</p>
        )}
      </Stage>
      {mine.length > 0 ? (
        <Card title={to('queuesTitle')} lead={to('queuesLead')}>
          <ul className="grid min-w-0 gap-3 md:grid-cols-2">
            {mine.map((queue) => {
              const { href, icon } = queues[queue.queue];
              return (
                <li key={queue.queue}>
                  <Link href={href} className={`flex h-full min-h-11 items-center gap-3 rounded-control border p-4 hover:border-blue-300 ${queue.count > 0 ? 'border-line' : 'border-line-soft text-muted'}`}>
                    <Icon name={icon} className="size-5 shrink-0 text-blue-600" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-body font-semibold">{to(`queues.${queue.queue}`)}</span>
                      <span className="text-label text-muted">{queue.count > 0 && queue.since ? to('since', { when: formatDateTime(queue.since, locale) }) : to('clear')}</span>
                    </span>
                    <span className="num t-h2">{formatCount(queue.count)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}
      {running ? (
        <Card
          title={to('running.title')}
          lead={running.length > 0 ? to('running.lead') : undefined}
          action={
            <Link href="/admin/campaigns?status=active" className={buttonClass('text')}>
              {to('running.all')}
            </Link>
          }
        >
          {running.length > 0 ? (
            <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
              {running.map((campaign) => (
                <li key={campaign.id} className="flex min-w-0 flex-col gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link href={`/admin/campaigns/${campaign.id}`} className={textLinkClass}>
                        <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
                      </Link>
                      <span className="text-label text-muted">
                        <LocalText ar={campaign.client_ar} en={campaign.client_en} locale={locale} />
                        {campaign.ends_at ? ` · ${to('running.ends', { when: formatDate(campaign.ends_at, locale) })}` : ''}
                        {' · '}
                        {campaign.manager_name ? to('running.manager', { name: campaign.manager_name }) : to('running.noManager')}
                      </span>
                    </div>
                    <CampaignStatusChip status={campaign.status} />
                  </div>
                  <p className="text-small">
                    {to('running.budget')} <Amount halalas={campaign.budget} simulated={campaign.is_simulated} locale={locale} />
                  </p>
                  <BudgetBar
                    spent={campaign.spent}
                    reserved={campaign.reserved}
                    remaining={campaign.remaining}
                    total={campaign.budget}
                    currency={to('running.currency')}
                    labels={{ spent: to('running.spent'), reserved: to('running.reserved'), remaining: to('running.remaining') }}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="megaphone" level={3} title={to('running.noneTitle')} body={to('running.noneBody')} />
          )}
        </Card>
      ) : null}
    </PanelShell>
  );
}
