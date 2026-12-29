import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { publicEnv } from '@/lib/env';
import { enterTrialAction } from '@/lib/trial-actions';
import { doorOf, TRIAL_NEXT } from '@/lib/trial';
import { Alert } from '@/components/ui/alert';
import { AuthForm } from '@/components/auth/auth-form';
import { AuthShell } from '@/components/auth/auth-shell';

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  await pageStart(props);
  const t = await getTranslations('auth.trial');
  return { title: t('metaTitle'), robots: { index: false, follow: false } };
}

/**
 * The door of the closed trial (lib/trial.ts). The proxy shows it in place of whatever page was asked
 * for, at that page's own address, and says in a header where to go on to.
 */
export default async function TrialPage(props: PageProps) {
  await pageStart(props);
  const door = doorOf({ code: process.env.TRIAL_CODE, appEnv: publicEnv.NEXT_PUBLIC_APP_ENV });
  const next = (await headers()).get(TRIAL_NEXT);
  if (door === 'open' || next === null) notFound();
  const t = await getTranslations('auth.trial');
  const tc = await getTranslations('auth.common');
  return (
    <AuthShell stageTitle={t('stageTitle')} stageLead={t('stageLead')} title={t('title')} lead={door === 'asks' ? t('lead') : undefined}>
      {door === 'asks' ? (
        <AuthForm action={enterTrialAction} hidden={{ next }} submit={t('submit')} pending={tc('pending')} fields={[{ name: 'trial_code', label: t('code'), autoComplete: 'off', plain: true }]} />
      ) : (
        <Alert tone="info">{t('shut')}</Alert>
      )}
    </AuthShell>
  );
}
