import { getTranslations } from 'next-intl/server';
import { auditEntries } from '@/lib/administration/data';
import { auditGroups } from '@/lib/administration/vocabulary';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { dayStartIso, isDay } from '@/lib/dates';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { agencyRoles } from '@/lib/validation/auth';
import { choiceParam, isUuid } from '@/lib/validation/campaigns';
import { AuditRow, auditGrid } from '@/components/admin-settings/audit-entry';
import { addressOf } from '@/components/campaigns/address';
import { byDay, nearDay, shortDay } from '@/components/notices/moments';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { Button, buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, SelectField } from '@/components/ui/field';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'audit' }, ({ t }) => t('adminAudit.title'));

const DAY_MS = 24 * 60 * 60 * 1000;
/** Riyadh keeps the same offset all year, so a day later is always 24 hours later. */
const dayAfterIso = (day: string) => new Date(new Date(dayStartIso(day)).getTime() + DAY_MS).toISOString();

/** Who did what, and when. The owner's alone (BR §1); nothing in it can be changed or deleted, by anybody. */
export default async function AuditPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/audit', []);
  const group = choiceParam(query('group') ?? undefined, auditGroups);
  const uuidOf = (name: string) => {
    const value = query(name);
    return value && isUuid(value) ? value : undefined;
  };
  const dayOf = (name: string) => {
    const value = query(name);
    return isDay(value) ? value : undefined;
  };
  const [actor, entity, from, to] = [uuidOf('actor'), uuidOf('entity'), dayOf('from'), dayOf('to')];
  const before = /^[1-9]\d{0,14}$/.test(query('before') ?? '') ? Number(query('before')) : undefined;
  const { rows, older } = await auditEntries({ group, actor, entity, from: from && dayStartIso(from), to: to && dayAfterIso(to), before });
  const t = await getTranslations('adminAudit');
  const td = await getTranslations('campaignParts.day');
  const tr = await getTranslations('roles');
  const filter = { group, actor, entity, from, to };
  const filtered = Object.values(filter).some((value) => value !== undefined);
  const actorName = actor ? (rows.find((row) => row.actor_id === actor)?.actor_name ?? t('somebody')) : null;
  const roleOf = (role: string | null) => (role !== null && (agencyRoles as readonly string[]).includes(role) ? tr(role as (typeof agencyRoles)[number]) : null);

  return (
    <PanelShell context={context} panel="admin" current="audit">
      <PageHeader title={t('title')} lead={t('lead')} />
      {/* A plain GET form: a filtered log keeps its address. */}
      <form method="get" className="grid min-w-0 grid-cols-2 items-end gap-3 md:flex">
        {actor ? <input type="hidden" name="actor" value={actor} /> : null}
        {entity ? <input type="hidden" name="entity" value={entity} /> : null}
        <SelectField name="group" label={t('filter.group')} placeholder={t('filter.all')} defaultValue={group ?? ''} options={auditGroups.map((value) => ({ value, label: t(`groups.${value}`) }))} className="col-span-2 min-w-0 md:w-64" />
        <Field type="date" name="from" label={t('filter.from')} defaultValue={from} className="min-w-0" />
        <Field type="date" name="to" label={t('filter.to')} defaultValue={to} className="min-w-0" />
        <div className="col-span-2 flex items-center gap-1 max-md:*:flex-1">
          <Button type="submit" variant="secondary">
            {t('filter.apply')}
          </Button>
          {filtered || before ? (
            <Link href="/admin/audit" className={buttonClass('text')}>
              {t('filter.clear')}
            </Link>
          ) : null}
        </div>
      </form>
      <p className="text-label -mt-1 flex flex-wrap gap-x-4 text-muted">
        {actorName ? <span className="font-semibold text-ink">{t.rich('only.actor', { person: actorName, name: (chunks) => <bdi>{chunks}</bdi> })}</span> : null}
        {entity ? <span className="font-semibold text-ink">{t('only.entity')}</span> : null}
        <span>{td('riyadh')}</span>
      </p>
      <div className={`${surfaceClass} overflow-hidden`}>
        {rows.length > 0 ? (
          <>
            <div aria-hidden="true" className={`text-micro hidden border-b border-line px-5 py-2.5 font-medium text-muted md:grid ${auditGrid}`}>
              {(['time', 'who', 'what', 'change'] as const).map((column) => (
                <span key={column}>{t(`columns.${column}`)}</span>
              ))}
            </div>
            {byDay(rows, (row) => row.at).map(({ day, at, rows: entries }) => {
              const near = nearDay(at, locale);
              return (
                <section key={day} aria-labelledby={`day-${day}`} className="not-last:border-b not-last:border-line-soft">
                  <h2 id={`day-${day}`} className="text-label border-b border-line-soft bg-paper px-4 py-1.5 font-semibold md:px-5">
                    {near ? <>{near} </> : null}
                    <span className={near ? 'font-normal text-muted' : ''}>{shortDay(at, locale)}</span>
                  </h2>
                  <ol className="flex min-w-0 flex-col">
                    {entries.map((row) => (
                      <AuditRow key={row.id} row={row} role={roleOf(row.actor_role)} actor={actor !== undefined} entity={entity !== undefined} locale={locale} />
                    ))}
                  </ol>
                </section>
              );
            })}
          </>
        ) : (
          <EmptyState icon="search" title={t('empty.title')} body={t(filtered || before ? 'empty.filtered' : 'empty.body')} />
        )}
      </div>
      {older !== null || before ? (
        <nav aria-label={t('pages')} className="flex flex-wrap gap-3">
          {older !== null ? (
            <Link href={addressOf('/admin/audit', { ...filter, before: String(older) })} className={buttonClass('secondary')}>
              {t('older')}
            </Link>
          ) : null}
          {before ? (
            <Link href={addressOf('/admin/audit', filter)} className={buttonClass('text')}>
              {t('newest')}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </PanelShell>
  );
}
