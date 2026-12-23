import { getTranslations } from 'next-intl/server';
import { Link, redirect } from '@/lib/i18n/navigation';
import { signOutAction } from '@/lib/auth/actions';
import { getSessionContext, homePathOf, panelsOf, suspendedBrandsOf } from '@/lib/auth/context';
import { requireSignedIn } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { AuthShell } from '@/components/auth/auth-shell';

export const generateMetadata = panelMetadata(null, async ({ t }) => {
  const context = await getSessionContext();
  return context === null ? null : t(context.has_profile && context.status !== 'active' ? 'auth.suspended.title' : 'auth.suspended.orgTitle');
});

/**
 * Says that something is on hold, in one of two variants:
 * - the person's own account is not active: nothing of theirs can be opened;
 * - the account is fine, but the client organisation they belong to was put on hold by the
 *   agency: the advertiser dashboard cannot be opened, and anything else they have still can.
 * Anybody else has nothing to read here and is sent to where they belong.
 */
export default async function SuspendedPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireSignedIn();
  const t = await getTranslations('auth.suspended');
  const tc = await getTranslations('auth.common');

  const signOut = (
    <form action={signOutAction}>
      <button type="submit" className={buttonClass('secondary', 'w-full')}>
        {tc('signOut')}
      </button>
    </form>
  );

  if (context.has_profile && context.status !== 'active') {
    return (
      <AuthShell stageTitle={t('stageTitle')} stageLead={t('stageLead')} title={t('title')}>
        <Alert tone="wait">{t('lead')}</Alert>
        {signOut}
      </AuthShell>
    );
  }

  // The dashboard acts for one organisation, the first; so the first one on hold is the one named.
  const [org] = suspendedBrandsOf(context);
  // Sign-up and the second step come first, as everywhere. `homePathOf` answers this page
  // only for the person the lines below are written for, so nobody is sent round in a circle.
  if (!org || context.brands.length > 0 || !context.has_profile || context.mfa_required) {
    return redirect({ href: homePathOf(context), locale });
  }

  const name = locale === 'en' && org.name_en ? org.name_en : org.name_ar;
  const others = panelsOf(context);
  return (
    <AuthShell stageTitle={t('orgStageTitle')} stageLead={t('stageLead')} title={t('orgTitle')}>
      <Alert tone="wait">{t.rich('orgBody', { org: name, name: (chunks) => <bdi>{chunks}</bdi> })}</Alert>
      <div className="flex flex-col gap-3">
        {others.includes('admin') ? (
          <Link href="/admin" className={buttonClass('primary', 'w-full')}>
            {t('orgOpenAdmin')}
          </Link>
        ) : null}
        {others.includes('clipper') ? (
          <Link href="/clipper" className={buttonClass(others.includes('admin') ? 'secondary' : 'primary', 'w-full')}>
            {t('orgOpenClipper')}
          </Link>
        ) : null}
        {signOut}
      </div>
    </AuthShell>
  );
}
