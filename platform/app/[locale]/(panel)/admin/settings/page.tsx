import { getTranslations } from 'next-intl/server';
import { allReasons, settings as loadSettings } from '@/lib/administration/data';
import type { Setting } from '@/lib/administration/narrow';
import { fixedSettings, limitNames, settingGroups, settingKinds, settingParts, type SettingGroup, type SettingKey } from '@/lib/administration/vocabulary';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatAmount, formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { ReasonForm } from '@/components/admin-settings/reason-form';
import { SettingForm } from '@/components/admin-settings/setting-form';
import { textLinkClass } from '@/components/auth/auth-shell';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { Fold } from '@/components/campaigns/fold';
import { SectionNav } from '@/components/campaigns/section-nav';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'settings' }, ({ t }) => t('adminSettings.title'));

const textOf = (value: unknown): string => (typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'boolean' ? String(value) : '');
const insideOf = (value: unknown, name: string): unknown => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[name] : undefined);

/** The agency's limits, periods and rates. The owner's alone, each change kept in the audit log (BR §11). */
export default async function SettingsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/settings', []);
  const [settings, reasons] = await Promise.all([loadSettings(), allReasons()]);
  const t = await getTranslations('adminSettings');
  const tp = await getTranslations('panel');
  const tt = await getTranslations('team');

  // An amount is kept in halalas and typed and shown in riyals.
  const range = (setting: Setting | undefined, figure: (value: number) => string = formatCount): string => {
    const { min, max } = setting?.rule ?? { min: null, max: null };
    return min === null || max === null ? '' : t('range', { min: figure(min), max: figure(max) });
  };
  const last = (setting: Setting | undefined): string | undefined =>
    setting?.updated_at ? t('last', { when: formatDateTime(setting.updated_at, locale), name: setting.updated_by_name ?? '—' }) : undefined;

  const formOf = (key: SettingKey) => {
    const setting = settings.get(key);
    const common = { setting: key, last: last(setting) };
    if (key === 'rate_limits') {
      return Object.entries((setting?.value ?? {}) as Record<string, unknown>).map(([name, entry]) => (
        <SettingForm
          key={name}
          setting={key}
          part={name}
          label={(limitNames as readonly string[]).includes(name) ? t(`limits.${name as (typeof limitNames)[number]}`) : name}
          value=""
          limit={{ max: textOf(insideOf(entry, 'max')), window: textOf(insideOf(entry, 'window_minutes')) }}
        />
      ));
    }
    if (key === 'fraud_thresholds' || key === 'upload_limits_mb') {
      return settingParts[key].map((part) => (
        <SettingForm key={part} {...common} part={part} label={t(`parts.${part}.label`)} hint={`${t(`parts.${part}.hint`)} ${range(setting)}`} value={textOf(insideOf(setting?.value, part))} />
      ));
    }
    const inRiyals = settingKinds[key] === 'amount';
    const hint = `${t(`items.${key}.hint`)} ${range(setting, inRiyals ? formatAmount : formatCount)}`.trim();
    const options =
      key === 'payouts_frozen'
        ? (['false', 'true'] as const).map((value) => ({ value, label: t(`choices.payouts_frozen.${value}`) }))
        : key === 'require_dual_control'
        ? (['true', 'false'] as const).map((value) => ({ value, label: t(`choices.require_dual_control.${value}`) }))
        : key === 'min_views_mode'
          ? (['threshold', 'excess'] as const).map((value) => ({ value, label: t(`choices.min_views_mode.${value}`) }))
          : key === 'clipper_signup'
            ? (['application', 'invite_only'] as const).map((value) => ({ value, label: t(`choices.clipper_signup.${value}`) }))
            : key === 'vat_base'
              ? [{ value: '', label: t('choices.vat_base.none') }, ...(['fee_only', 'full'] as const).map((value) => ({ value, label: t(`choices.vat_base.${value}`) }))]
              : undefined;
    return <SettingForm key={key} {...common} label={t(`items.${key}.label`)} hint={hint} value={inRiyals && typeof setting?.value === 'number' ? (setting.value / 100).toFixed(2) : textOf(setting?.value)} options={options} />;
  };

  const groups = Object.keys(settingGroups) as SettingGroup[];
  const sort = Math.max(0, ...reasons.map((reason) => reason.sort)) + 10;

  return (
    <PanelShell context={context} panel="admin" current="settings">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage.title', { count: Object.keys(settingKinds).length })}>
        <p className="text-body max-w-[65ch] text-blue-on">{t('stage.body')}</p>
      </Stage>
      <p className="text-small text-muted">
        {t('reauth')}{' '}
        <Link href={{ pathname: '/mfa', query: { next: '/admin/settings' } }} className={textLinkClass}>
          {tt('reauthLink')}
        </Link>
      </p>
      <SectionNav label={t('nav')} sections={[...groups.map((id) => ({ id: id as string, label: t(`groups.${id}.title`) })), { id: 'reasons', label: t('reasons.title') }, { id: 'fixed', label: t('fixed.title') }]} />
      {groups.map((group) => {
        const forms = settingGroups[group].map((key) => formOf(key));
        return (
          <section key={group} id={group} className="scroll-mt-24">
            <Card title={t(`groups.${group}.title`)} lead={t(`groups.${group}.lead`)}>
              {group === 'limits' ? (
                <Fold summary={t('limitsOpen')}>
                  <div className="flex min-w-0 flex-col gap-4">{forms}</div>
                </Fold>
              ) : (
                forms
              )}
            </Card>
          </section>
        );
      })}
      <section id="reasons" className="scroll-mt-24">
        <Card title={t('reasons.title')} lead={t('reasons.lead')}>
          <ul className="flex min-w-0 flex-col gap-2">
            {reasons.map((reason) => (
              <li key={reason.code}>
                <Fold
                  summary={
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <bdi dir="ltr" className="num">
                        {reason.code}
                      </bdi>
                      <span>{locale === 'ar' ? reason.label_ar : reason.label_en}</span>
                      <StatusChip tone={reason.kind === 'fraud' ? 'no' : reason.kind === 'fixable' ? 'wait' : 'mute'}>{t(`reasons.kinds.${reason.kind}`)}</StatusChip>
                      {reason.active ? null : <StatusChip tone="mute">{t('reasons.off')}</StatusChip>}
                    </span>
                  }
                >
                  <ReasonForm reason={reason} nextSort={sort} />
                </Fold>
              </li>
            ))}
            <li>
              <Fold summary={t('reasons.new')}>
                <ReasonForm nextSort={sort} />
              </Fold>
            </li>
          </ul>
        </Card>
      </section>
      <section id="fixed" className="scroll-mt-24">
        <Card title={t('fixed.title')} lead={t('fixed.lead')}>
          <DefinitionList
            columns={2}
            items={(Object.keys(fixedSettings) as (keyof typeof fixedSettings)[]).map((key) => ({
              label: t(`fixed.items.${key}`),
              value: t(`fixed.why.${fixedSettings[key]}`),
            }))}
          />
        </Card>
      </section>
    </PanelShell>
  );
}
