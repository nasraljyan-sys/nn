'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { startMfaSetupAction, verifyMfaAction, type MfaSetup as Setup } from '@/lib/auth/actions';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { SubmitButton } from '@/components/ui/submit-button';
import { AuthForm } from './auth-form';
import { useFormMessages } from './use-form-messages';

/** Two steps: show the QR code (and the key, for typing by hand), then confirm with a first code. */
export function MfaSetup({ next }: { next?: string }) {
  const t = useTranslations('auth.mfa');
  const tc = useTranslations('auth.common');
  const [state, start] = useActionState<FormState<Setup>>(startMfaSetupAction, null);
  const { formError } = useFormMessages(state);

  if (!state?.ok) {
    return (
      <form action={start} className="flex flex-col gap-5">
        {formError ? <Alert tone="no">{formError}</Alert> : null}
        <ol className="text-small flex list-decimal flex-col gap-2 ps-5 text-muted">
          <li>{t('step1')}</li>
          <li>{t('step2')}</li>
          <li>{t('step3')}</li>
        </ol>
        <SubmitButton pendingLabel={tc('pending')} className="w-full">
          {t('start')}
        </SubmitButton>
      </form>
    );
  }

  const { factorId, qr, secret } = state.data;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-5">
        {/* The image is an SVG data URL produced by the auth service, not a remote file. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={t('qrAlt')} width={176} height={176} className="size-44 rounded-control border border-line bg-surface p-2" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-label font-semibold text-muted">{t('secretLabel')}</span>
          <code dir="ltr" className="text-small rounded-chip bg-line-soft px-3 py-2 font-semibold break-all">
            {secret}
          </code>
        </div>
      </div>
      <AuthForm
        action={verifyMfaAction}
        hidden={{ factor_id: factorId, ...(next ? { next } : {}) }}
        submit={t('confirm')}
        pending={tc('pending')}
        fields={[{ name: 'code', label: t('code'), autoComplete: 'one-time-code', code: true }]}
      />
    </div>
  );
}
