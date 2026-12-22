import { getTranslations } from 'next-intl/server';
import { redirect } from '@/lib/i18n/navigation';
import { signOutAction } from '@/lib/auth/actions';
import { requireSignedIn } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { safeNextPath } from '@/lib/auth/safe-next';
import { buttonClass } from '@/components/ui/button';
import { AuthShell } from '@/components/auth/auth-shell';
import { MfaSetup } from '@/components/auth/mfa-setup';

/** Switching on the authenticator app. Mandatory for agency staff, optional for everyone else. */
export default async function MfaSetupPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireSignedIn('/mfa/setup');
  if (context.mfa_enrolled) redirect({ href: context.mfa_required ? '/mfa' : '/account', locale });

  const t = await getTranslations('auth.mfa');
  const tc = await getTranslations('auth.common');
  const staff = context.agency_roles.length > 0;
  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t('setupTitle')}
      lead={staff ? t('setupLeadStaff') : t('setupLead')}
      footer={
        <form action={signOutAction}>
          <button type="submit" className={buttonClass('text')}>
            {tc('signOut')}
          </button>
        </form>
      }
    >
      <MfaSetup next={safeNextPath(query('next')) ?? undefined} />
    </AuthShell>
  );
}
