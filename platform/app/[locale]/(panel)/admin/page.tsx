import { getTranslations } from 'next-intl/server';
import { operations } from '@/lib/administration/data';
import { queueNames } from '@/lib/administration/vocabulary';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { upkeep } from '@/lib/campaigns/upkeep';
import { todayInRiyadh } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { Figures, type Figure } from '@/components/admin-ops/figures';
import { RunningBudgets } from '@/components/admin-ops/running-budgets';
import { Waited, waitTone } from '@/components/admin-ops/waited';
import { Worklist } from '@/components/admin-ops/worklist';
import { ClipColumns } from '@/components/ui/clip-columns';
import { Tag } from '@/components/ui/chips';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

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
  const arrived = daily?.reduce((sum, day) => sum + day.clips, 0) ?? 0;

  const figures: Figure[] = [
    { label: to('figures.waiting'), value: <span className="num">{formatCount(waiting)}</span> },
    { label: to('figures.oldest'), value: oldest ? <Waited since={oldest} locale={locale} plain /> : <span aria-hidden="true">—</span>, tone: oldest ? waitTone(oldest) : undefined },
  ];
  if (daily) {
    const today = daily.find((day) => day.day === todayInRiyadh())?.clips ?? 0;
    figures.push(
      { label: to('figures.today'), value: <span className="num">{formatCount(today)}</span> },
      { label: to('figures.fortnight'), value: <span className="num">{formatCount(arrived)}</span>, wideOnly: true },
    );
  }

  return (
    <PanelShell context={context} panel="admin" current="">
      <PageHeader
        title={t('admin.home.title')}
        chip={
          <ul className="flex flex-wrap gap-1.5 text-muted" aria-label={t('yourRoles')}>
            {context.agency_roles.map((role) => (
              <li key={role} className="flex">
                <Tag>{tr(role)}</Tag>
              </li>
            ))}
          </ul>
        }
      />
      <Figures label={to('figures.label')} items={figures} />
      <div className={`grid min-w-0 gap-x-6 gap-y-6 ${running || arrived > 0 ? 'desk:grid-cols-[minmax(0,1fr)_300px]' : ''} desk:items-start`}>
        <Worklist queues={mine} locale={locale} />
        {running || arrived > 0 ? (
          <div className="grid min-w-0 content-start items-start gap-6 md:max-desk:grid-cols-2">
            {running ? <RunningBudgets campaigns={running} locale={locale} /> : null}
            {daily && arrived > 0 ? (
              <section aria-label={to('daily.title')} className="border-b border-line">
                <ClipColumns
                  title={to('daily.title')}
                  unit={to('daily.unit')}
                  columns={daily.map((day) => ({ label: formatDate(day.day, locale), value: day.clips, display: formatCount(day.clips) }))}
                  tableHeaders={{ item: to('daily.day'), value: to('daily.clips') }}
                />
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </PanelShell>
  );
}
