import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { myWithdrawals } from '@/lib/finance/data';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { Fold } from '@/components/campaigns/fold';
import { FreeText } from '@/components/campaigns/long-text';
import { AsRows } from '@/components/clipper-campaigns/as-rows';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { TitleChip } from '@/components/clipper-campaigns/title-chip';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { MethodForm } from '@/components/finance/method-form';
import { ReauthNote } from '@/components/finance/reauth-note';
import { RequestLog } from '@/components/rewards/request-log';
import { WithdrawPanel } from '@/components/rewards/withdraw-panel';
import { openRequestOf } from '@/components/rewards/withdraw-state';
import { Alert } from '@/components/ui/alert';
import { Card, surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'withdrawals' }, ({ t }) => t('clipperWithdrawals.title'));

/** Asking for a withdrawal, where it is sent, and every request before it. Simulated money only (D7). */
export default async function WithdrawalsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper/withdrawals');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('clipperWithdrawals');
  if (standing === 'applied') {
    const applicant = await myClipperApplication(context.user_id);
    return (
      <PanelShell context={context} panel="clipper" current="withdrawals">
        <PageHeader title={t('title')} />
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} />
      </PanelShell>
    );
  }

  const mine = await myWithdrawals();
  if (!mine) throw new Error('clipper_withdrawals() did not answer a clipper');
  const { method, is_simulated: simulated } = mine;
  const open = openRequestOf(mine);
  const past = mine.items.filter((item) => item !== open);
  const methodForm = <MethodForm key={method?.id ?? 'none'} name={method?.holder_name ?? context.full_name ?? ''} replaces={method !== null} />;

  return (
    <PanelShell context={context} panel="clipper" current="withdrawals">
      <PageHeader title={t('title')} />
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_340px] desk:grid-rows-[auto_1fr]">
        <section className={`${surfaceClass} grid self-start md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]`}>
          <div className="flex min-w-0 flex-col gap-4 p-4 md:p-6">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-label flex items-center gap-2 font-semibold text-muted">
                <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-blue-600" />
                {t('stage')}
              </h2>
              <p>
                <Amount halalas={mine.available} simulated={simulated} size="stage" locale={locale} />
              </p>
            </div>
            <p className="text-small flex flex-wrap items-baseline gap-x-2 text-muted">
              {t('paidTotal')}
              <span className="font-semibold text-ink">
                <Amount halalas={mine.paid} locale={locale} />
              </span>
            </p>
            <p className="text-label mt-auto max-w-[52ch] text-muted">
              {t('rule')} {simulated ? t('simulated') : null}
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-4 border-t border-line p-4 md:border-s md:border-t-0 md:p-6">
            <h2 className="t-h4">{t(open ? 'open.title' : 'request.title')}</h2>
            <WithdrawPanel mine={mine} locale={locale} />
          </div>
        </section>

        <div id="method" className="min-w-0 scroll-mt-24 desk:row-span-2">
          <Card
            title={t('method.title')}
            action={
              method ? (
                <TitleChip>
                  <StatusChip tone={method.verified ? 'ok' : 'wait'}>{t(method.verified ? 'method.verified' : 'method.unverified')}</StatusChip>
                </TitleChip>
              ) : undefined
            }
          >
            {/* Not the card's lead: beside it the state of the method would fall to a line of its own. */}
            {simulated ? <p className="text-label -mt-3 text-muted">{t('method.simulatedLead')}</p> : null}
            {mine.refused ? (
              <Alert tone="no">
                {t('method.refused')} <bdi>{mine.refused.note}</bdi>
              </Alert>
            ) : null}
            {method ? (
              <AsRows>
                <DefinitionList
                  items={[
                    { label: t('method.holder'), value: <FreeText text={method.holder_name} /> },
                    { label: t('method.kindLabel'), value: t(`method.kind.${method.kind}`) },
                  ]}
                />
              </AsRows>
            ) : null}
            {!mine.approved || open ? null : !context.mfa_enrolled ? (
              <ReauthNote next="/clipper/withdrawals" enrolled={false} />
            ) : method ? (
              <Fold summary={t('method.replaceOpen')}>
                <p className="text-small text-muted">{t('method.replaceNote', { hours: mine.change_delay_hours })}</p>
                <ReauthNote next="/clipper/withdrawals" />
                {methodForm}
              </Fold>
            ) : (
              <>
                <ReauthNote next="/clipper/withdrawals" />
                {methodForm}
              </>
            )}
          </Card>
        </div>

        {past.length > 0 ? (
          <section className={`${surfaceClass} self-start`}>
            <h2 className="t-h4 px-4 pt-4 pb-3 md:px-5">{t('past')}</h2>
            <div className="border-t border-line md:border-t-0">
              <RequestLog items={past} label={t('past')} locale={locale} />
            </div>
          </section>
        ) : open ? null : (
          <EmptyState icon="wallet" title={t('empty')} body={t('emptyBody')} />
        )}
      </div>
    </PanelShell>
  );
}
