import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { signUpClipperAction } from '@/lib/auth/actions';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { createClient } from '@/lib/supabase/server';
import { Alert } from '@/components/ui/alert';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

export default async function SignUpClipperPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('auth.signupClipper');
  const tc = await getTranslations('auth.common');
  const supabase = await createClient();
  const { data } = await supabase.rpc('signup_options');
  const open = (data as { clipper_signup?: string } | null)?.clipper_signup === 'application';

  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t('title')}
      lead={open ? t('lead') : undefined}
      footer={
        <p>
          {tc('haveAccount')}{' '}
          <Link href="/login" className={textLinkClass}>
            {tc('signIn')}
          </Link>
        </p>
      }
    >
      {open ? (
        <AuthForm
          action={signUpClipperAction}
          submit={t('submit')}
          pending={tc('pending')}
          fields={[
            { name: 'full_name', label: tc('fullName'), autoComplete: 'name' },
            { name: 'email', label: tc('email'), type: 'email', autoComplete: 'username' },
            { name: 'password', label: tc('password'), type: 'password', autoComplete: 'new-password', hint: tc('passwordHint') },
          ]}
        />
      ) : (
        <Alert tone="info">{t('closed')}</Alert>
      )}
    </AuthShell>
  );
}
