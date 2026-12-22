import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { acceptInviteAction, inviteSignUpAction, signOutAction } from '@/lib/auth/actions';
import { getSessionContext } from '@/lib/auth/context';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { createClient } from '@/lib/supabase/server';
import { inviteToken } from '@/lib/validation/auth';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

interface Preview {
  org_name_ar: string;
  org_name_en: string | null;
  org_type: 'agency' | 'brand';
  email: string;
}

/** The page an invitation link opens. The token is used once, by the invited address only. */
export default async function InvitePage(props: PageProps<{ token: string }>) {
  const { locale, params } = await pageStart(props);
  const t = await getTranslations('auth.invite');
  const tc = await getTranslations('auth.common');
  const token = inviteToken.safeParse(params.token);

  const supabase = await createClient();
  const preview = token.success
    ? ((await supabase.rpc('invite_preview', { p_token: token.data })).data as Preview | null)
    : null;

  if (!token.success || !preview) {
    return (
      <AuthShell stageTitle={t('stageTitle')} stageLead={t('stageLead')} title={t('invalidTitle')}>
        <Alert tone="no">{t('invalidLead')}</Alert>
        <p>
          <Link href="/login" className={textLinkClass}>
            {tc('backToSignIn')}
          </Link>
        </p>
      </AuthShell>
    );
  }

  const org = locale === 'en' && preview.org_name_en ? preview.org_name_en : preview.org_name_ar;
  const lead = t(preview.org_type === 'agency' ? 'leadAgency' : 'leadBrand', { org });
  const context = await getSessionContext();
  const nextHere = `/invite/${token.data}`;

  if (!context) {
    return (
      <AuthShell
        stageTitle={t('stageTitle')}
        stageLead={t('stageLead')}
        title={t('title', { org })}
        lead={lead}
        footer={
          <p>
            {tc('haveAccount')}{' '}
            <Link href={{ pathname: '/login', query: { next: nextHere } }} className={textLinkClass}>
              {tc('signIn')}
            </Link>
          </p>
        }
      >
        <AuthForm
          action={inviteSignUpAction}
          hidden={{ token: token.data }}
          submit={t('createAccount')}
          pending={tc('pending')}
          fields={[
            { name: 'email_shown', label: tc('email'), type: 'email', defaultValue: preview.email, readOnly: true },
            { name: 'full_name', label: tc('fullName'), autoComplete: 'name' },
            { name: 'password', label: tc('password'), type: 'password', autoComplete: 'new-password', hint: tc('passwordHint') },
          ]}
        />
      </AuthShell>
    );
  }

  if (context.email.toLowerCase() !== preview.email.toLowerCase()) {
    return (
      <AuthShell stageTitle={t('stageTitle')} stageLead={t('stageLead')} title={t('title', { org })} lead={lead}>
        <Alert tone="wait">{t('wrongAccount', { invited: preview.email, current: context.email })}</Alert>
        <form action={signOutAction}>
          <button type="submit" className={buttonClass('secondary', 'w-full')}>
            {tc('signOut')}
          </button>
        </form>
      </AuthShell>
    );
  }

  let knownName = context.full_name ?? '';
  if (!context.has_profile) {
    const { data } = await supabase.auth.getUser();
    const fromSignUp = data.user?.user_metadata?.full_name;
    if (typeof fromSignUp === 'string') knownName = fromSignUp;
  }

  return (
    <AuthShell stageTitle={t('stageTitle')} stageLead={t('stageLead')} title={t('title', { org })} lead={lead}>
      <AuthForm
        action={acceptInviteAction}
        hidden={{ token: token.data }}
        submit={t('accept', { org })}
        pending={tc('pending')}
        fields={context.has_profile ? [] : [{ name: 'full_name', label: tc('fullName'), autoComplete: 'name', defaultValue: knownName }]}
      />
    </AuthShell>
  );
}
