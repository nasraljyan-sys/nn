import { getTranslations } from 'next-intl/server';
import { decideApplicationAction } from '@/lib/campaigns/people-actions';
import type { Application } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { httpUrl } from '@/lib/validation/site';
import { textLinkClass } from '@/components/auth/auth-shell';
import { CommandButton } from '@/components/campaigns/command-button';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { FreeText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';

/** One application waiting for a decision: who is applying, what they sent, and the two answers. */
export async function ApplicationItem({ application, locale }: { application: Application; locale: Locale }) {
  const t = await getTranslations('adminClippers.applications');
  const ta = await getTranslations('application');
  const tc = await getTranslations('campaignParts.content');
  const tp = await getTranslations('platforms');
  const { country, city, bio, answers, sample_links: samples } = application;
  const missing = <span className="text-muted">{t('notGiven')}</span>;
  const free = (value: string | null) => (value?.trim() ? <FreeText text={value} /> : missing);

  const items: Definition[] = [
    { label: ta('country'), value: free(country) },
    { label: ta('city'), value: free(city) },
    { label: ta('bio'), value: free(bio), wide: true },
    {
      label: t('accounts'),
      value:
        answers.accounts.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {answers.accounts.map((account, index) => (
              <li key={index} className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-small text-muted">{tp(account.platform)}</span>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <bdi dir="ltr">{account.handle}</bdi>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          missing
        ),
    },
    {
      label: t('samples'),
      value:
        samples.length > 0 ? (
          <ul className="flex flex-col">
            {samples.map((link, index) => (
              <li key={index} className="flex min-w-0">
                {/* The applicant wrote it: only an ordinary web address becomes a link. */}
                {httpUrl.safeParse(link).success ? (
                  <a href={link} target="_blank" rel="noopener noreferrer nofollow" className={`inline-flex min-h-11 min-w-0 items-center ${textLinkClass}`}>
                    <span className="[overflow-wrap:anywhere]">
                      <bdi dir="ltr">{link.replace(/^https?:\/\//i, '')}</bdi>
                    </span>
                    <span className="sr-only">({tc('newTab')})</span>
                  </a>
                ) : (
                  <span className="[overflow-wrap:anywhere]">
                    <bdi dir="ltr">{link}</bdi>
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          missing
        ),
    },
  ];

  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-control border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-body font-bold [overflow-wrap:anywhere]">
            <bdi>{application.display_name}</bdi>
          </h3>
          <p className="text-small [overflow-wrap:anywhere] text-muted">
            <bdi>{application.full_name}</bdi>
          </p>
          <a href={`mailto:${application.email}`} className={`text-small inline-flex min-h-11 items-center ${textLinkClass}`}>
            <span className="[overflow-wrap:anywhere]">
              <bdi dir="ltr">{application.email}</bdi>
            </span>
          </a>
        </div>
        <p className="text-small text-muted">{ta('sentOn', { date: formatDate(application.created_at, locale) })}</p>
      </div>
      <DefinitionList columns={2} items={items} />
      <div className="flex flex-wrap items-start gap-3 border-t border-line-soft pt-4">
        <CommandButton
          action={decideApplicationAction}
          hidden={{ application_id: application.id, decision: 'approved' }}
          label={t('accept')}
          pending={t('accepting')}
          confirm={{ question: t('acceptAsk'), yes: t('accept'), no: t('acceptNo') }}
        />
        <ReasonDialog
          trigger={t('reject')}
          triggerVariant="secondary"
          tone="danger"
          title={t('rejectTitle')}
          body={<p>{t.rich('rejectBody', { person: application.display_name, name: (chunks) => <bdi className="font-semibold text-ink">{chunks}</bdi> })}</p>}
          reasonLabel={t('rejectReason')}
          reasonHint={t('rejectHint')}
          confirm={t('reject')}
          pending={t('rejecting')}
          cancel={t('rejectNo')}
          action={decideApplicationAction}
          hidden={{ application_id: application.id, decision: 'rejected' }}
        />
      </div>
    </li>
  );
}
