import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Link } from '@/lib/i18n/navigation';
import { confirmEmailAction } from '@/lib/auth/actions';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { localeOfPath, safeNextPath } from '@/lib/auth/safe-next';
import { serverEnv } from '@/lib/env.server';
import { Alert } from '@/components/ui/alert';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

/**
 * Where the links in our emails land. The link is used only when the person presses the
 * button: mail scanners that open links ahead of the reader cannot use it up.
 */
export default async function ConfirmPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const tokenHash = query('token_hash') ?? '';
  const type = query('type') ?? '';
  const rawNext = query('next');
  const origin = serverEnv().APP_ORIGIN;

  // Emails carry no language prefix; the address they continue to does.
  const wanted = localeOfPath(rawNext, origin);
  if (wanted === 'en' && locale !== 'en') {
    const params = new URLSearchParams({ token_hash: tokenHash, type, ...(rawNext ? { next: rawNext } : {}) });
    redirect(`/en/auth/confirm?${params.toString()}`);
  }

  const kind = type === 'recovery' ? 'recovery' : type === 'email_change' ? 'emailChange' : 'signup';
  const valid = /^(?:pkce_)?[0-9a-f]{20,128}$/i.test(tokenHash) && ['signup', 'recovery', 'email_change', 'email'].includes(type);
  const t = await getTranslations('auth.confirm');
  const tc = await getTranslations('auth.common');
  const next = safeNextPath(rawNext, origin);

  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={valid ? t(`${kind}Title`) : t('invalidTitle')}
      lead={valid ? t(`${kind}Lead`) : undefined}
      footer={
        <p>
          <Link href="/login" className={textLinkClass}>
            {tc('backToSignIn')}
          </Link>
        </p>
      }
    >
      {valid ? (
        <AuthForm
          action={confirmEmailAction}
          hidden={{ token_hash: tokenHash, type, ...(next ? { next } : {}) }}
          submit={t(`${kind}Submit`)}
          pending={tc('pending')}
          fields={[]}
        />
      ) : (
        <Alert tone="no">{t('invalidLead')}</Alert>
      )}
    </AuthShell>
  );
}
