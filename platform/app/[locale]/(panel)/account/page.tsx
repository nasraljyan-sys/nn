import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { myErasure } from '@/lib/account/data';
import { disableMfaAction } from '@/lib/auth/actions';
import { requireUser } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { createClient } from '@/lib/supabase/server';
import { EraseCard } from '@/components/account/erase-card';
import { ProfileForm } from '@/components/auth/profile-form';
import { Card, PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { ActionButton } from '@/components/ui/action-button';
import { buttonClass } from '@/components/ui/button';
import { StatusChip } from '@/components/ui/status-chip';

export const generateMetadata = panelMetadata(null, ({ t }) => t('account.eyebrow'));

export default async function AccountPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireUser('/account');
  const t = await getTranslations('account');
  const tc = await getTranslations('auth.common');
  const supabase = await createClient();
  const [{ data: profile }, erasure] = await Promise.all([supabase.from('profiles').select('phone').eq('id', context.user_id).maybeSingle(), myErasure()]);
  const staff = context.agency_roles.length > 0;

  return (
    <PanelShell context={context} panel="account" current="account">
      <PageHeader
        title={t('eyebrow')}
        lead={
          <span className="[overflow-wrap:anywhere]">
            {context.full_name ? <><bdi className="font-semibold text-ink">{context.full_name}</bdi> · </> : null}
            <bdi dir="ltr">{context.email}</bdi>
          </span>
        }
      />
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-2 desk:items-start">
        <Card title={t('profileTitle')}>
          <ProfileForm fullName={context.full_name ?? ''} locale={context.locale ?? 'ar'} phone={profile?.phone ?? ''} saved={query('saved') === '1'} />
        </Card>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          <Card title={t('securityTitle')}>
            <div className="flex min-w-0 flex-col divide-y divide-line-soft border-t border-line-soft">
              <SecurityRow
                title={t('mfa')}
                chip={<StatusChip tone={context.mfa_enrolled ? 'ok' : 'mute'}>{context.mfa_enrolled ? t('mfaOn') : t('mfaOff')}</StatusChip>}
                lead={staff ? t('mfaLeadStaff') : t('mfaLead')}
              >
                {context.mfa_enrolled ? (
                  staff ? null : (
                    <ActionButton
                      action={disableMfaAction}
                      label={t('mfaDisable')}
                      pending={tc('pending')}
                      variant="danger"
                      confirm={{ question: t('mfaDisableQuestion'), yes: t('mfaDisableYes'), no: t('cancel') }}
                    />
                  )
                ) : (
                  <Link href="/mfa/setup" className={buttonClass('secondary')}>
                    {t('mfaEnable')}
                  </Link>
                )}
              </SecurityRow>
              <SecurityRow title={tc('password')} lead={t('passwordLead')}>
                <Link href="/reset-password" className={buttonClass('secondary')}>
                  {t('passwordChange')}
                </Link>
              </SecurityRow>
            </div>
          </Card>
          {erasure ? <EraseCard erasure={erasure} locale={locale} /> : null}
        </div>
      </div>
    </PanelShell>
  );
}

/** One way the account is protected: what it is, how it stands, and what may be done about it. */
function SecurityRow({ title, chip, lead, children }: { title: string; chip?: ReactNode; lead: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 py-4 last:pb-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="text-body flex flex-wrap items-center gap-2 font-semibold">
          {title}
          {chip}
        </h3>
        <p className="text-small max-w-[60ch] text-muted">{lead}</p>
      </div>
      {children}
    </div>
  );
}
