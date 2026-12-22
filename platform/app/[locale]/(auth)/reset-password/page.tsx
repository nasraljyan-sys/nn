import { getTranslations } from 'next-intl/server';
import { updatePasswordAction } from '@/lib/auth/actions';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell } from '@/components/auth/auth-shell';

/** Reached from the reset link (which signs the person in) or from the account page. */
export default async function ResetPasswordPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('auth.reset');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell stageTitle={t('stageTitle')} stageLead={t('stageLead')} title={t('title')} lead={t('lead')}>
      <AuthForm
        action={updatePasswordAction}
        submit={t('submit')}
        pending={tc('pending')}
        fields={[{ name: 'password', label: t('password'), type: 'password', autoComplete: 'new-password', hint: tc('passwordHint') }]}
      />
    </AuthShell>
  );
}
