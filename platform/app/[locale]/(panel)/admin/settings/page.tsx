import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { allReasons, emailsLeave, settings as loadSettings } from '@/lib/administration/data';
import type { Setting } from '@/lib/administration/narrow';
import { fixedSettings, limitNames, settingGroups, settingKinds, settingParts, type SettingGroup, type SettingKey } from '@/lib/administration/vocabulary';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatAmount, formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { OpenRow } from '@/components/admin-settings/open-row';
import { ReasonForm } from '@/components/admin-settings/reason-form';
import { SettingForm } from '@/components/admin-settings/setting-form';
import { SideIndex } from '@/components/admin-settings/side-index';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Amount } from '@/components/campaigns/amount';
import { Mark } from '@/components/finance/queue-parts';
import { shortDay } from '@/components/notices/moments';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { surfaceClass } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'settings' }, ({ t }) => t('adminSettings.title'));

const textOf = (value: unknown): string => (typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'boolean' ? String(value) : '');
const insideOf = (value: unknown, name: string): unknown => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[name] : undefined);

/** What the figure of a setting counts. A figure that is not here is a plain number. */
const units = {
  hold_days: 'days',
  earning_window_days: 'days',
  appeal_window_days: 'days',
  invite_ttl_days: 'days',
  fix_window_hours: 'hours',
  social_account_claim_hours: 'hours',
  payout_method_change_delay_hours: 'hours',
  reauth_window_minutes: 'minutes',
  session_idle_minutes_agency: 'minutes',
  session_idle_minutes_other: 'minutes',
  evidence_retention_months: 'months',
  close_submissions_pct: 'percent',
  vat_rate: 'percent',
  min_withdrawal: 'riyals',
  view_jump_pct: 'percent',
  video: 'megabytes',
  image: 'megabytes',
  document: 'megabytes',
} as const satisfies Partial<Record<SettingKey | (typeof settingParts)[keyof typeof settingParts][number], string>>;

/** The values a choice may take, in the order they are offered. */
const choices = {
  payouts_frozen: ['false', 'true'],
  require_dual_control: ['true', 'false'],
  min_views_mode: ['threshold', 'excess'],
  clipper_signup: ['application', 'invite_only'],
  vat_base: ['none', 'fee_only', 'full'],
} as const;

/** Settings whose change reaches everybody at once, or cannot be taken back. */
const careful = ['require_dual_control', 'payouts_frozen', 'evidence_retention_months'] as const;

/** The agency's limits, periods and rates. The owner's alone, each change kept in the audit log (BR §11). */
export default async function SettingsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/settings', []);
  const [settings, reasons] = await Promise.all([loadSettings(), allReasons()]);
  const t = await getTranslations('adminSettings');
  const tt = await getTranslations('team');

  // An amount is kept in halalas and typed and shown in riyals.
  const range = (setting: Setting | undefined, figure: (value: number) => string = formatCount): string => {
    const { min, max } = setting?.rule ?? { min: null, max: null };
    return min === null || max === null ? '' : t('range', { min: figure(min), max: figure(max) });
  };
  const last = (setting: Setting | undefined): ReactNode =>
    setting?.updated_at ? (
      <time dateTime={setting.updated_at} title={formatDateTime(setting.updated_at, locale)}>
        <span className="desk:hidden">{t('last')} </span>
        {shortDay(setting.updated_at, locale)}
        {setting.updated_by_name ? (
          <span className="ms-1 text-ink desk:ms-0 desk:block">
            <bdi>{setting.updated_by_name}</bdi>
          </span>
        ) : null}
      </time>
    ) : (
      <span className="max-desk:hidden">{t('never')}</span>
    );
  /** What the box takes, under it: "In days, from 1 to 90." */
  const takes = (name: string, setting: Setting | undefined, amount = false): string | undefined => {
    const unit = name in units ? t(`units.${units[name as keyof typeof units]}.in`) : null;
    return [unit, range(setting, amount ? formatAmount : formatCount)].filter(Boolean).join(' ') || undefined;
  };
  const figureOf = (name: string, value: unknown): ReactNode => {
    if (typeof value !== 'number') return <span className="font-normal text-muted">{t('unset')}</span>;
    const n = () => <span className="num text-[17px] font-extrabold">{formatCount(value)}</span>;
    if (!(name in units)) return n();
    const unit = units[name as keyof typeof units];
    if (unit === 'riyals') return <Amount halalas={value} locale={locale} />;
    if (unit === 'percent') return <bdi dir="ltr" className="num text-[17px] font-extrabold">{formatCount(value)}%</bdi>;
    // A long time given in minutes is said once more in hours or days, which is how people think of it.
    const longer = unit !== 'minutes' || value < 60 || value % 60 !== 0 ? null : value % 1440 === 0 ? (['days', value / 1440] as const) : (['hours', value / 60] as const);
    return (
      <>
        {t.rich(`units.${unit}.value`, { count: value, n })}
        {longer ? <span className="text-label block font-normal text-muted">{t.rich(`units.${longer[0]}.value`, { count: longer[1], n: () => <span className="num">{formatCount(longer[1])}</span> })}</span> : null}
      </>
    );
  };

  const rowsOf = (key: SettingKey): ReactNode => {
    const setting = settings.get(key);
    if (key === 'rate_limits') {
      return Object.entries((setting?.value ?? {}) as Record<string, unknown>).map(([name, entry]) => {
        const label = (limitNames as readonly string[]).includes(name) ? t(`limits.${name as (typeof limitNames)[number]}`) : name;
        const [max, window] = [insideOf(entry, 'max'), insideOf(entry, 'window_minutes')];
        return (
          <OpenRow
            key={name}
            name={label}
            value={typeof max === 'number' && typeof window === 'number' ? t.rich('limitValue', { count: window, max: () => <span className="num text-[17px] font-extrabold">{formatCount(max)}</span>, n: () => <span className="num">{formatCount(window)}</span> }) : null}
            edit={t('edit')}
          >
            <SettingForm setting={key} part={name} label={label} value="" limit={{ max: textOf(max), window: textOf(window) }} />
          </OpenRow>
        );
      });
    }
    if (key === 'fraud_thresholds' || key === 'upload_limits_mb') {
      return settingParts[key].map((part) => {
        const value = insideOf(setting?.value, part);
        const off = part === 'view_jump_pct' && typeof value !== 'number';
        return (
          <OpenRow key={part} name={t(`parts.${part}.label`)} what={t(`parts.${part}.hint`)} value={off ? <span className="font-normal text-muted">{t('stopped')}</span> : figureOf(part, value)} last={last(setting)} edit={t('edit')}>
            <SettingForm setting={key} part={part} label={t(`parts.${part}.label`)} hint={takes(part, setting)} value={textOf(value)} />
          </OpenRow>
        );
      });
    }
    const options =
      key === 'vat_base'
        ? choices.vat_base.map((value) => ({ value: value === 'none' ? '' : value, label: t(`choices.vat_base.${value}`) }))
        : key in choices
          ? choices[key as 'min_views_mode'].map((value) => ({ value: value as string, label: t(`choices.${key as 'min_views_mode'}.${value}`) }))
          : undefined;
    const inRiyals = settingKinds[key] === 'amount';
    const chosen = options?.find((option) => option.value === textOf(setting?.value))?.label;
    // Not chosen yet, or the brake is on: the two values that somebody has to act on.
    const waits = (key === 'vat_base' && textOf(setting?.value) === '') || (key === 'payouts_frozen' && setting?.value === true) || (key === 'require_dual_control' && setting?.value === false);
    return (
      <OpenRow
        key={key}
        name={t(`items.${key}.label`)}
        what={t(`items.${key}.hint`)}
        mark={
          (careful as readonly string[]).includes(key) ? (
            <span className="text-label mt-0.5 flex items-center gap-1.5 font-semibold text-wait-fg">
              <Icon name="alert" className="size-4" />
              {t(`careful.${key as (typeof careful)[number]}`)}
            </span>
          ) : null
        }
        value={options ? <span className={waits ? 'text-wait-fg' : ''}>{chosen}</span> : figureOf(key, setting?.value)}
        last={last(setting)}
        edit={t('edit')}
      >
        <SettingForm setting={key} label={t(`items.${key}.label`)} hint={takes(key, setting, inRiyals)} value={inRiyals && typeof setting?.value === 'number' ? (setting.value / 100).toFixed(2) : textOf(setting?.value)} options={options} />
      </OpenRow>
    );
  };

  const groups = Object.keys(settingGroups) as SettingGroup[];
  const sort = Math.max(0, ...reasons.map((reason) => reason.sort)) + 10;
  const limits = Object.keys((settings.get('rate_limits')?.value ?? {}) as object).length;

  return (
    <PanelShell context={context} panel="admin" current="settings">
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[176px_minmax(0,1fr)] desk:items-start">
        <SideIndex label={t('nav')} parts={[...groups.map((id) => ({ id: id as string, label: t(`groups.${id}.title`) })), { id: 'reasons', label: t('reasons.title') }, { id: 'fixed', label: t('fixed.title') }]} />
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          <Mark tone="quiet" icon="lock">
            {t('reauth')}{' '}
            <Link href={{ pathname: '/mfa', query: { next: '/admin/settings' } }} className={textLinkClass}>
              {tt('reauthLink')}
            </Link>
          </Mark>
          {groups.map((group) => (
            <Part key={group} id={group} title={t(`groups.${group}.title`)} lead={t(`groups.${group}.lead`)}>
              {group === 'limits' ? (
                <details className="group/all">
                  <summary className="text-small flex min-h-11 cursor-pointer list-none items-center gap-1.5 border-t border-line-soft px-4 font-semibold text-blue-700 md:px-5 [&::-webkit-details-marker]:hidden">
                    {t('limitsOpen')}
                    <span className="num text-label font-medium text-muted">{formatCount(limits)}</span>
                    <Icon name="chevron" className="ms-auto size-4 transition-transform duration-150 group-open/all:rotate-180" />
                  </summary>
                  {settingGroups[group].map((key) => rowsOf(key))}
                </details>
              ) : (
                settingGroups[group].map((key) => rowsOf(key))
              )}
            </Part>
          ))}
          <Part id="reasons" title={t('reasons.title')} lead={t('reasons.lead')}>
            <ul className="min-w-0">
              {reasons.map((reason) => (
                <li key={reason.code}>
                  <OpenRow
                    name={
                      <span className="flex min-w-0 items-baseline gap-2.5">
                        <bdi dir="ltr" className="num w-8 shrink-0 text-muted">
                          {reason.code}
                        </bdi>
                        <span className="min-w-0">{locale === 'ar' ? reason.label_ar : reason.label_en}</span>
                      </span>
                    }
                    value={<StatusChip tone={reason.kind === 'fraud' ? 'no' : reason.kind === 'fixable' ? 'wait' : 'mute'}>{t(`reasons.kinds.${reason.kind}`)}</StatusChip>}
                    last={reason.active ? null : t('reasons.off')}
                    edit={t('edit')}
                  >
                    <ReasonForm reason={reason} nextSort={sort} />
                  </OpenRow>
                </li>
              ))}
              <li>
                <OpenRow
                  name={
                    <span className="flex items-center gap-2 text-blue-700">
                      <Icon name="plus" className="size-5" />
                      {t('reasons.new')}
                    </span>
                  }
                  edit=""
                >
                  <ReasonForm nextSort={sort} />
                </OpenRow>
              </li>
            </ul>
          </Part>
          <Part id="fixed" title={t('fixed.title')} lead={t('fixed.lead')}>
            <dl className="min-w-0">
              {(Object.keys(fixedSettings) as (keyof typeof fixedSettings)[]).map((key) => {
                const why = fixedSettings[key];
                return (
                  <div key={key} className="grid min-w-0 gap-x-5 gap-y-0.5 border-t border-line-soft px-4 py-3 md:grid-cols-[200px_minmax(0,1fr)] md:px-5">
                    <dt className="text-small font-semibold">{t(`fixed.items.${key}`)}</dt>
                    <dd className="text-small text-muted">{t(`fixed.why.${why === 'mail' ? (emailsLeave(settings) ? 'mailOn' : 'mailOff') : why}`)}</dd>
                  </div>
                );
              })}
            </dl>
          </Part>
        </div>
      </div>
    </PanelShell>
  );
}

/** One part of the page: its name, a sentence, and its rows. */
function Part({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${surfaceClass} scroll-mt-24 overflow-hidden desk:scroll-mt-12`}>
      <div className="flex flex-wrap items-baseline gap-x-3 px-4 py-3 md:px-5">
        <h2 id={`${id}-title`} className="t-h4">
          {title}
        </h2>
        <p className="text-label text-muted">{lead}</p>
      </div>
      {children}
    </section>
  );
}
