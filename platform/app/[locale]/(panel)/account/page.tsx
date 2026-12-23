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
import { Card, PanelShell, Stage } from '@/components/panel/panel-shell';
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
      <Stage eyebrow={t('eyebrow')} title={context.full_name ?? ''}>
        <p className="text-body break-all text-blue-on">
          <bdi dir="ltr">{context.email}</bdi>
        </p>
      </Stage>

      <Card title={t('profileTitle')}>
        <ProfileForm
          fullName={context.full_name ?? ''}
          locale={context.locale ?? 'ar'}
          phone={profile?.phone ?? ''}
          saved={query('saved') === '1'}
        />
      </Card>

      <Card title={t('securityTitle')}>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold">{t('mfa')}</span>
            <StatusChip tone={context.mfa_enrolled ? 'ok' : 'mute'}>{context.mfa_enrolled ? t('mfaOn') : t('mfaOff')}</StatusChip>
          </div>
          <p className="text-small max-w-[60ch] text-muted">{staff ? t('mfaLeadStaff') : t('mfaLead')}</p>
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
            <div>
              <Link href="/mfa/setup" className={buttonClass('secondary')}>
                {t('mfaEnable')}
              </Link>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 border-t border-line-soft pt-4">
          <span className="font-semibold">{tc('password')}</span>
          <p className="text-small max-w-[60ch] text-muted">{t('passwordLead')}</p>
          <div>
            <Link href="/reset-password" className={buttonClass('secondary')}>
              {t('passwordChange')}
            </Link>
          </div>
        </div>
      </Card>
      {erasure ? <EraseCard erasure={erasure} locale={locale} /> : null}
    </PanelShell>
  );
}
