import { getTranslations } from 'next-intl/server';
import { redirect } from '@/lib/i18n/navigation';
import { Link } from '@/lib/i18n/navigation';
import { signInAction } from '@/lib/auth/actions';
import { getSessionContext, homePathOf } from '@/lib/auth/context';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { safeNextPath } from '@/lib/auth/safe-next';
import { Alert } from '@/components/ui/alert';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

export default async function LoginPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const next = safeNextPath(query('next'));
  const context = await getSessionContext();
  if (context) redirect({ href: next && !context.mfa_required && context.has_profile ? next : homePathOf(context), locale });

  const t = await getTranslations('auth.login');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t('title')}
      footer={
        <>
          <p>
            <Link href="/forgot-password" className={textLinkClass}>
              {t('forgot')}
            </Link>
          </p>
          <p>
            {t('noAccount')}{' '}
            <Link href="/signup" className={textLinkClass}>
              {t('signUp')}
            </Link>
          </p>
        </>
      }
    >
      {query('reason') === 'expired' ? <Alert tone="info">{t('expired')}</Alert> : null}
      <AuthForm
        action={signInAction}
        hidden={next ? { next } : undefined}
        submit={t('submit')}
        pending={tc('pending')}
        fields={[
          { name: 'email', label: tc('email'), type: 'email', autoComplete: 'username' },
          { name: 'password', label: tc('password'), type: 'password', autoComplete: 'current-password' },
        ]}
      />
    </AuthShell>
  );
}
