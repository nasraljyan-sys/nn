import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { signUpBrandAction } from '@/lib/auth/actions';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

export default async function SignUpBrandPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('auth.signupBrand');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t('title')}
      lead={t('lead')}
      footer={
        <p>
          {tc('haveAccount')}{' '}
          <Link href="/login" className={textLinkClass}>
            {tc('signIn')}
          </Link>
        </p>
      }
    >
      <AuthForm
        action={signUpBrandAction}
        submit={t('submit')}
        pending={tc('pending')}
        fields={[
          { name: 'full_name', label: tc('fullName'), autoComplete: 'name' },
          { name: 'org_name', label: t('orgName'), autoComplete: 'organization', hint: t('orgNameHint') },
          { name: 'email', label: tc('email'), type: 'email', autoComplete: 'username' },
          { name: 'password', label: tc('password'), type: 'password', autoComplete: 'new-password', hint: tc('passwordHint') },
        ]}
      />
    </AuthShell>
  );
}
