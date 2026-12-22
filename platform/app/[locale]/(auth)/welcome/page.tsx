import { getTranslations } from 'next-intl/server';
import { Link, redirect } from '@/lib/i18n/navigation';
import { completeSignupAction, signOutAction } from '@/lib/auth/actions';
import { homePathOf } from '@/lib/auth/context';
import { requireSignedIn } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { buttonClass } from '@/components/ui/button';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell } from '@/components/auth/auth-shell';

/**
 * For a confirmed account that has no profile yet — rare: sign-up normally finishes by
 * itself when the email is confirmed. The person says what they are and we finish here.
 */
export default async function WelcomePage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireSignedIn('/welcome');
  if (context.has_profile) redirect({ href: homePathOf(context), locale });

  const t = await getTranslations('auth.welcome');
  const tc = await getTranslations('auth.common');
  const ts = await getTranslations('auth.signup');
  const tb = await getTranslations('auth.signupBrand');
  const kind = query('as') === 'brand' ? 'brand' : query('as') === 'clipper' ? 'clipper' : null;

  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t('title')}
      lead={t('lead')}
      footer={
        <form action={signOutAction}>
          <button type="submit" className={buttonClass('text')}>
            {tc('signOut')}
          </button>
        </form>
      }
    >
      {kind ? (
        <AuthForm
          action={completeSignupAction}
          hidden={{ kind }}
          submit={t('submit')}
          pending={tc('pending')}
          fields={[
            { name: 'full_name', label: tc('fullName'), autoComplete: 'name' },
            ...(kind === 'brand' ? [{ name: 'org_name', label: tb('orgName'), autoComplete: 'organization', hint: tb('orgNameHint') }] : []),
          ]}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {(['brand', 'clipper'] as const).map((option) => (
            <li key={option}>
              <Link
                href={{ pathname: '/welcome', query: { as: option } }}
                className="flex flex-col gap-1 rounded-card border border-line p-5 transition-colors duration-100 hover:border-blue-300"
              >
                <span className="font-display text-xl leading-[1.3] font-extrabold">{ts(`${option}Title`)}</span>
                <span className="text-small text-muted">{ts(`${option}Lead`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AuthShell>
  );
}
