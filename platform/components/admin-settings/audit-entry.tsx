import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { changesOf, type AuditEntry } from '@/lib/administration/narrow';
import { auditActions, auditHref, auditKeyOf, settingKeys, type AuditAction, type SettingKey } from '@/lib/administration/vocabulary';
import { campaignStatuses } from '@/lib/campaigns/vocabulary';
import { clipStatuses } from '@/lib/clips/vocabulary';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { textLinkClass } from '@/components/auth/auth-shell';
import { addressOf } from '@/components/campaigns/address';
import { Amount } from '@/components/campaigns/amount';
import { clock } from '@/components/notices/moments';
import { SimulatedChip } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';

/** The columns of the log on wide screens; on phones an entry is a few short lines. */
export const auditGrid = 'md:grid-cols-[52px_minmax(0,0.8fr)_minmax(0,1.5fr)_minmax(0,1.2fr)_20px] md:gap-x-5';

const isKnown = (action: string): action is AuditAction => (auditActions as readonly string[]).includes(action);
const has = <T extends string>(list: readonly T[], value: unknown): value is T => (list as readonly unknown[]).includes(value);

/** One entry of the log. Closed: when, who, what, and what it changed in short; open: everything that was written down. */
export async function AuditRow({ row, role, actor, entity, locale }: { row: AuditEntry; role: string | null; /** The log already shows this person alone. */ actor: boolean; /** The log already shows this record alone. */ entity: boolean; locale: Locale }) {
  const t = await getTranslations('adminAudit');
  const campaign = await getTranslations('campaigns.status');
  const clip = await getTranslations('clips.status');
  const setting = await getTranslations('adminSettings.items');
  const href = auditHref(row.entity, row.entity_id);
  const changes = changesOf(row);

  /** A stage of a campaign or a clip in words. Of anything else the action itself says it, and the stored word is in the open entry. */
  const statusOf = (value: unknown): ReactNode =>
    row.entity === 'campaigns' && has(campaignStatuses, value) ? campaign(value) : row.entity === 'clips' && has(clipStatuses, value) ? clip(value) : null;
  const shortOf = (value: unknown): ReactNode =>
    typeof value === 'number' ? <span className="num">{formatCount(value)}</span> : typeof value === 'boolean' || (typeof value === 'string' && value.length <= 24) ? <bdi dir="ltr">{String(value)}</bdi> : null;
  /** The one change worth a line of the list. Everything else is a press away. */
  const glance = (): [before: ReactNode, after: ReactNode] => {
    const { before, after } = row;
    const stage = statusOf(after?.status);
    if (stage) return [statusOf(before?.status), stage];
    if (row.action === 'setting.updated') return [shortOf(before?.value), shortOf(after?.value)];
    if (typeof after?.views === 'number') return [shortOf(before?.approved_views), shortOf(after.views)];
    const amount = after?.total ?? after?.amount;
    if (typeof amount === 'number') return [null, <Amount key="amount" halalas={amount} locale={locale} />];
    return [null, shortOf(after?.number ?? after?.handle)];
  };
  const [was, is] = glance();
  const key = row.after?.key ?? row.before?.key;
  const about = row.action === 'setting.updated' && has(settingKeys, key) && setting.has(`${key as SettingKey}.label` as never) ? setting(`${key}.label` as never) : null;

  return (
    <li className="min-w-0 border-b border-line-soft last:border-0">
      <details className="group">
        <summary className={`text-small grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-x-3 gap-y-0.5 px-4 py-2.5 transition-colors duration-100 group-open:bg-blue-100/50 hover:bg-paper md:min-h-12 md:px-5 [&::-webkit-details-marker]:hidden ${auditGrid}`}>
          <time dateTime={row.at} title={formatDateTime(row.at, locale)} className="text-label font-semibold text-muted max-md:order-2">
            <span className="num">{clock(row.at)}</span>
          </time>
          <span className="min-w-0 truncate max-md:order-4 max-md:col-span-3 max-md:text-label max-md:text-muted">
            <bdi>{row.actor_name ?? t(row.actor_id === null ? 'system' : 'somebody')}</bdi>
          </span>
          <span className="flex min-w-0 flex-col max-md:order-1">
            <h3 className="text-small leading-snug font-semibold">{isKnown(row.action) ? t(`actions.${auditKeyOf(row.action)}`) : <bdi dir="ltr">{row.action}</bdi>}</h3>
            {about ? <span className="text-label leading-snug text-muted">{about}</span> : null}
          </span>
          <span className="text-label flex min-w-0 flex-wrap items-center gap-x-2 leading-snug max-md:order-5 max-md:col-span-3 max-md:empty:hidden">
            {was ? (
              <>
                <span className="text-muted">
                  <span className="sr-only">{t('was')} </span>
                  {was}
                </span>
                <Icon name="arrow" flip className="size-3.5 text-muted" />
              </>
            ) : null}
            {is ? <span className="font-semibold">{is}</span> : null}
            {is && row.after?.simulated === true ? <SimulatedChip /> : null}
          </span>
          <Icon name="chevron" className="size-5 justify-self-end text-muted transition-transform duration-150 group-open:rotate-180 max-md:order-3" />
        </summary>
        <div className="flex min-w-0 flex-col gap-3 bg-blue-100/50 px-4 pt-1 pb-4 md:px-5">
          {changes.length > 0 ? (
            <dl aria-label={t('details')} className="text-label min-w-0 rounded-control bg-surface px-4 ring-1 ring-line">
              {changes.map((change) => (
                <div key={change.name} className="grid min-w-0 gap-x-4 gap-y-0.5 border-b border-line-soft py-2.5 last:border-0 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)]">
                  <dt className="font-semibold [overflow-wrap:anywhere] text-muted">
                    <bdi dir="ltr">{change.name}</bdi>
                  </dt>
                  <dd className="flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere] whitespace-pre-line">
                    {change.before !== null ? (
                      <span className="text-muted">
                        {t('was')} <bdi>{change.before}</bdi>
                      </span>
                    ) : null}
                    <span className="font-medium">{change.after === null ? t('emptied') : <bdi>{change.after}</bdi>}</span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="text-label flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
            <time dateTime={row.at}>{formatDateTime(row.at, locale)}</time>
            {role ? <span>{role}</span> : null}
            {row.ip ? <bdi dir="ltr">{row.ip}</bdi> : null}
            {href ? (
              <Link href={href} className={`${textLinkClass} inline-flex min-h-6 items-center max-md:min-h-11`}>
                {t('open')}
              </Link>
            ) : null}
            {row.entity_id && !entity ? (
              <Link href={addressOf('/admin/audit', { entity: row.entity_id })} className={`${textLinkClass} inline-flex min-h-6 items-center max-md:min-h-11`}>
                {t('sameRecord')}
              </Link>
            ) : null}
            {row.actor_id && !actor ? (
              <Link href={addressOf('/admin/audit', { actor: row.actor_id })} className={`${textLinkClass} inline-flex min-h-6 items-center max-md:min-h-11`}>
                {t('samePerson')}
              </Link>
            ) : null}
          </p>
        </div>
      </details>
    </li>
  );
}
