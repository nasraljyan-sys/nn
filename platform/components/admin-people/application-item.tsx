import { getTranslations } from 'next-intl/server';
import { decideApplicationAction } from '@/lib/campaigns/people-actions';
import type { Application } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { httpUrl } from '@/lib/validation/site';
import { CommandButton } from '@/components/campaigns/command-button';
import { FreeText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Icon } from '@/components/ui/icon';
import { PlatformIcon } from '@/components/ui/platform-icon';

/** One application waiting for a decision: who is applying, what they sent, and the two answers. */
export async function ApplicationItem({ application, locale }: { application: Application; locale: Locale }) {
  const t = await getTranslations('adminClippers.applications');
  const ta = await getTranslations('application');
  const tc = await getTranslations('campaignParts.content');
  const tp = await getTranslations('platforms');
  const { country, city, bio, answers, sample_links: samples } = application;
  const missing = <span className="text-muted">{t('notGiven')}</span>;

  const place = [country, city].filter((part) => part?.trim()).join(' · ');

  return (
    <li className="grid min-w-0 items-start gap-x-6 gap-y-3 px-4 py-4 md:grid-cols-[14rem_minmax(0,1fr)] md:px-5 desk:grid-cols-[14rem_minmax(0,1fr)_auto]">
      <div className="flex min-w-0 flex-col items-start">
        <h3 className="text-body font-bold [overflow-wrap:anywhere]">
          <bdi>{application.display_name}</bdi>
        </h3>
        {application.full_name.trim() === application.display_name.trim() ? null : (
          <p className="text-small [overflow-wrap:anywhere] text-muted">
            <bdi>{application.full_name}</bdi>
          </p>
        )}
        <a href={`mailto:${application.email}`} className="text-label inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline md:min-h-6">
          <span className="[overflow-wrap:anywhere]">
            <bdi dir="ltr">{application.email}</bdi>
          </span>
        </a>
        <p className="text-micro text-muted">{ta('sentOn', { date: formatDate(application.created_at, locale) })}</p>
      </div>
      <dl className="text-small grid min-w-0 gap-x-6 gap-y-2.5 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-micro text-muted">{t('accounts')}</dt>
          <dd>
            {answers.accounts.length > 0 ? (
              <ul className="flex flex-col gap-0.5">
                {answers.accounts.map((account, index) => (
                  <li key={index} className="flex flex-wrap items-center gap-x-1.5">
                    <PlatformIcon platform={account.platform} className="size-4 text-muted" />
                    <span className="sr-only">{tp(account.platform)}</span>
                    <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                      <bdi dir="ltr">{account.handle}</bdi>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              missing
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-micro text-muted">
            {ta('country')} · {ta('city')}
          </dt>
          <dd className="font-medium [overflow-wrap:anywhere]">{place ? <bdi>{place}</bdi> : missing}</dd>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <dt className="text-micro text-muted">{t('samples')}</dt>
          <dd>
            {samples.length > 0 ? (
              <ul className="flex min-w-0 flex-col">
                {samples.map((link, index) => (
                  <li key={index} className="flex min-w-0">
                    {/* The applicant wrote it: only an ordinary web address becomes a link. */}
                    {httpUrl.safeParse(link).success ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex min-h-11 min-w-0 items-center gap-1.5 font-semibold text-blue-700 underline-offset-4 hover:underline md:min-h-7"
                      >
                        <Icon name="external" className="size-4" />
                        <span className="min-w-0 [overflow-wrap:anywhere]">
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
            )}
          </dd>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <dt className="text-micro text-muted">{ta('bio')}</dt>
          <dd className="max-w-[75ch]">{bio?.trim() ? <FreeText text={bio} /> : missing}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-start gap-2 md:col-start-2 desk:col-start-3 desk:max-w-72 desk:justify-end">
        <CommandButton
          action={decideApplicationAction}
          variant="ok"
          hidden={{ application_id: application.id, decision: 'approved' }}
          label={t('accept')}
          pending={t('accepting')}
          confirm={{ question: t('acceptAsk'), yes: t('accept'), no: t('acceptNo') }}
        />
        <ReasonDialog
          trigger={t('reject')}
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
