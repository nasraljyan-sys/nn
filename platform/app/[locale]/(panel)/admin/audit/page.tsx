import { getTranslations } from 'next-intl/server';
import { auditEntries } from '@/lib/administration/data';
import { changesOf } from '@/lib/administration/narrow';
import { auditActions, auditGroups, auditHref, auditKeyOf, type AuditAction } from '@/lib/administration/vocabulary';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { dayStartIso, isDay } from '@/lib/dates';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { agencyRoles } from '@/lib/validation/auth';
import { choiceParam, isUuid } from '@/lib/validation/campaigns';
import { textLinkClass } from '@/components/auth/auth-shell';
import { addressOf } from '@/components/campaigns/address';
import { DayField } from '@/components/campaigns/day-field';
import { Fold } from '@/components/campaigns/fold';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SelectField } from '@/components/ui/field';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'audit' }, ({ t }) => t('adminAudit.title'));

const DAY_MS = 24 * 60 * 60 * 1000;
/** Riyadh keeps the same offset all year, so a day later is always 24 hours later. */
const dayAfterIso = (day: string) => new Date(new Date(dayStartIso(day)).getTime() + DAY_MS).toISOString();

const isKnown = (action: string): action is AuditAction => (auditActions as readonly string[]).includes(action);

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
  const tp = await getTranslations('panel');
  const tr = await getTranslations('roles');
  const filter = { group, actor, entity, from, to };
  const filtered = Object.values(filter).some((value) => value !== undefined);
  const actorName = actor ? (rows.find((row) => row.actor_id === actor)?.actor_name ?? t('somebody')) : null;
  const roleOf = (role: string | null) => (role !== null && (agencyRoles as readonly string[]).includes(role) ? tr(role as (typeof agencyRoles)[number]) : null);

  return (
    <PanelShell context={context} panel="admin" current="audit">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage.title')}>
        <p className="text-body max-w-[65ch] text-blue-on">{t('stage.body')}</p>
      </Stage>
      <Card title={t('filter.title')}>
        {/* A plain GET form: a filtered log keeps its address. */}
        <form method="get" className="flex min-w-0 flex-col gap-4">
          {actor ? <input type="hidden" name="actor" value={actor} /> : null}
          {entity ? <input type="hidden" name="entity" value={entity} /> : null}
          <div className="grid gap-4 md:grid-cols-3">
            <SelectField name="group" label={t('filter.group')} placeholder={t('filter.all')} defaultValue={group ?? ''} options={auditGroups.map((value) => ({ value, label: t(`groups.${value}`) }))} />
            <DayField name="from" label={t('filter.from')} defaultValue={from} />
            <DayField name="to" label={t('filter.to')} defaultValue={to} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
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
        {actorName ? <p className="text-small">{t.rich('only.actor', { person: actorName, name: (chunks) => <bdi className="font-semibold">{chunks}</bdi> })}</p> : null}
        {entity ? <p className="text-small">{t('only.entity')}</p> : null}
      </Card>
      {rows.length > 0 ? (
        <Card title={t('entries')}>
          <ol className="flex min-w-0 flex-col divide-y divide-line-soft">
            {rows.map((row) => {
              const href = auditHref(row.entity, row.entity_id);
              const changes = changesOf(row);
              const role = roleOf(row.actor_role);
              return (
                <li key={row.id} className="flex min-w-0 flex-col gap-2 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="text-body font-semibold">{isKnown(row.action) ? t(`actions.${auditKeyOf(row.action)}`) : <bdi dir="ltr">{row.action}</bdi>}</h3>
                    <time dateTime={row.at} className="text-label text-muted">
                      {formatDateTime(row.at, locale)}
                    </time>
                  </div>
                  <p className="text-small flex flex-wrap items-center gap-x-4 text-muted">
                    <span>
                      <bdi>{row.actor_name ?? t(row.actor_id === null ? 'system' : 'somebody')}</bdi>
                      {role ? ` · ${role}` : ''}
                    </span>
                    {row.ip ? <bdi dir="ltr">{row.ip}</bdi> : null}
                    {href ? (
                      <Link href={href} className={textLinkClass}>
                        {t('open')}
                      </Link>
                    ) : null}
                    {row.entity_id && !entity ? (
                      <Link href={addressOf('/admin/audit', { entity: row.entity_id })} className={textLinkClass}>
                        {t('sameRecord')}
                      </Link>
                    ) : null}
                    {row.actor_id && !actor ? (
                      <Link href={addressOf('/admin/audit', { actor: row.actor_id })} className={textLinkClass}>
                        {t('samePerson')}
                      </Link>
                    ) : null}
                  </p>
                  {changes.length > 0 ? (
                    <Fold summary={t('details')}>
                      <dl className="text-small flex min-w-0 flex-col gap-3">
                        {changes.map((change) => (
                          <div key={change.name} className="flex min-w-0 flex-col gap-0.5">
                            <dt className="text-label font-semibold text-muted">
                              <bdi dir="ltr">{change.name}</bdi>
                            </dt>
                            {change.before !== null ? (
                              <dd className="[overflow-wrap:anywhere] whitespace-pre-line text-muted">
                                {t('was')} <bdi>{change.before}</bdi>
                              </dd>
                            ) : null}
                            <dd className="[overflow-wrap:anywhere] whitespace-pre-line">{change.after === null ? t('emptied') : <bdi>{change.after}</bdi>}</dd>
                          </div>
                        ))}
                      </dl>
                    </Fold>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </Card>
      ) : (
        <EmptyState icon="search" title={t('empty.title')} body={t(filtered || before ? 'empty.filtered' : 'empty.body')} />
      )}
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
