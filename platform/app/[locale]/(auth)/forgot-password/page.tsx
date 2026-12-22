import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requestPasswordResetAction } from '@/lib/auth/actions';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

export default async function ForgotPasswordPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('auth.forgot');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t('title')}
      lead={t('lead')}
      footer={
        <p>
          <Link href="/login" className={textLinkClass}>
            {tc('backToSignIn')}
          </Link>
        </p>
      }
    >
      <AuthForm
        action={requestPasswordResetAction}
        submit={t('submit')}
        pending={tc('pending')}
        fields={[{ name: 'email', label: tc('email'), type: 'email', autoComplete: 'username' }]}
      />
    </AuthShell>
  );
}
