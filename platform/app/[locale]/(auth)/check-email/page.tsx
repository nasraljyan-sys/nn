import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

/** Shown after sign-up and after a reset request — the same words whether or not the address has an account. */
export default async function CheckEmailPage(props: PageProps) {
  const { query } = await pageStart(props);
  const kind = query('for') === 'reset' ? 'reset' : 'signup';
  const t = await getTranslations('auth.checkEmail');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t(`${kind}Title`)}
      lead={t(`${kind}Lead`)}
      footer={
        <p>
          <Link href="/login" className={textLinkClass}>
            {tc('backToSignIn')}
          </Link>
        </p>
      }
    >
      <p className="text-small text-muted">{t('spam')}</p>
    </AuthShell>
  );
}
