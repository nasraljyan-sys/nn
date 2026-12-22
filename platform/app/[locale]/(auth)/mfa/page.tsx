import { getTranslations } from 'next-intl/server';
import { redirect } from '@/lib/i18n/navigation';
import { signOutAction, verifyMfaAction } from '@/lib/auth/actions';
import { requireSignedIn } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { safeNextPath } from '@/lib/auth/safe-next';
import { buttonClass } from '@/components/ui/button';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell } from '@/components/auth/auth-shell';

/**
 * The second step of signing in. Also used to prove identity again before a sensitive
 * change (the page that needs it sends the person here with `next`).
 */
export default async function MfaPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireSignedIn('/mfa');
  if (!context.mfa_enrolled) redirect({ href: '/mfa/setup', locale });

  const next = safeNextPath(query('next'));
  const again = context.aal === 'aal2';
  const t = await getTranslations('auth.mfa');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={again ? t('againTitle') : t('title')}
      lead={again ? t('againLead') : t('lead')}
      footer={
        <form action={signOutAction}>
          <button type="submit" className={buttonClass('text')}>
            {tc('signOut')}
          </button>
        </form>
      }
    >
      <AuthForm
        action={verifyMfaAction}
        hidden={next ? { next } : undefined}
        submit={t('submit')}
        pending={tc('pending')}
        fields={[{ name: 'code', label: t('code'), autoComplete: 'one-time-code', code: true }]}
      />
    </AuthShell>
  );
}
