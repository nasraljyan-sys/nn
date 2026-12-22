import { getTranslations } from 'next-intl/server';
import { redirect } from '@/lib/i18n/navigation';
import { signOutAction } from '@/lib/auth/actions';
import { homePathOf } from '@/lib/auth/context';
import { requireSignedIn } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { AuthShell } from '@/components/auth/auth-shell';

export default async function SuspendedPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireSignedIn();
  if (context.status === 'active' || !context.has_profile) redirect({ href: homePathOf(context), locale });
  const t = await getTranslations('auth.suspended');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell stageTitle={t('stageTitle')} stageLead={t('stageLead')} title={t('title')}>
      <Alert tone="wait">{t('lead')}</Alert>
      <form action={signOutAction}>
        <button type="submit" className={buttonClass('secondary', 'w-full')}>
          {tc('signOut')}
        </button>
      </form>
    </AuthShell>
  );
}
