import { randomUUID } from 'node:crypto';
import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { myWithdrawals } from '@/lib/finance/data';
import type { MyWithdrawal } from '@/lib/finance/narrow';
import { cancelWithdrawalAction } from '@/lib/finance/actions';
import { withdrawalTone } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import { formatAmount } from '@/lib/money';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { Fold } from '@/components/campaigns/fold';
import { FreeText } from '@/components/campaigns/long-text';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { MethodForm } from '@/components/finance/method-form';
import { ReauthNote } from '@/components/finance/reauth-note';
import { WithdrawForm } from '@/components/finance/withdraw-form';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'withdrawals' }, ({ t }) => t('clipperWithdrawals.title'));

/** Asking for a withdrawal, where it is sent, and every request before it. Simulated money only (D7). */
export default async function WithdrawalsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper/withdrawals');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('clipperWithdrawals');
  const tp = await getTranslations('panel');
  const tc = await getTranslations('campaignParts');
  if (standing === 'applied') {
    const applicant = await myClipperApplication(context.user_id);
    return (
      <PanelShell context={context} panel="clipper" current="withdrawals">
        <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} />
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} />
      </PanelShell>
    );
  }

  const mine = await myWithdrawals();
  if (!mine) throw new Error('clipper_withdrawals() did not answer a clipper');
  const { method, is_simulated: simulated } = mine;
  const open = mine.items.find((item) => item.status === 'requested' || item.status === 'approved');
  const past = mine.items.filter((item) => item !== open);
  const waits = method !== null && method.verified && new Date(method.usable_from) > new Date();
  const amount = (halalas: number) => <Amount halalas={halalas} simulated={simulated && halalas > 0} locale={locale} />;
  // Why a request cannot be sent now, when that is known before asking; everything else is the server's answer.
  const why = !mine.approved
    ? 'hold'
    : open
      ? 'open'
      : mine.frozen
        ? 'frozen'
        : method === null
          ? 'noMethod'
          : !method.verified
            ? 'unverified'
            : waits
              ? 'waiting'
              : mine.available < mine.minimum || mine.available === 0
                ? 'below'
                : null;
  const facts = (item: MyWithdrawal) => (
    <DefinitionList
      columns={2}
      items={[
        { label: t('item.amount'), value: <Amount halalas={item.amount} simulated={item.is_simulated} locale={locale} /> },
        { label: t('item.asked'), value: formatDateTime(item.created_at, locale) },
        { label: t('item.to'), value: <FreeText text={item.holder_name} /> },
        ...(item.paid_at !== null ? [{ label: t('item.paid'), value: formatDateTime(item.paid_at, locale), note: item.reference !== null ? <bdi>{t('item.reference', { reference: item.reference })}</bdi> : undefined }] : []),
        ...(item.status === 'rejected' && item.note !== null ? [{ label: t('item.why'), value: <FreeText text={item.note} />, wide: true }] : []),
      ]}
    />
  );
  const methodForm = <MethodForm key={method?.id ?? 'none'} name={method?.holder_name ?? context.full_name ?? ''} replaces={method !== null} />;

  return (
    <PanelShell context={context} panel="clipper" current="withdrawals">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage')}>
        <p>
          <Amount halalas={mine.available} simulated={simulated} size="stage" locale={locale} />
        </p>
        {simulated ? <p className="text-body max-w-[60ch] text-blue-on">{t('simulated')}</p> : null}
      </Stage>
      {open ? (
        <Card title={t('open.title')} lead={t(`open.${open.status === 'approved' ? 'approved' : 'requested'}`)} action={<StatusChip tone={withdrawalTone[open.status]}>{t(`status.${open.status}`)}</StatusChip>}>
          {facts(open)}
          {open.status === 'requested' ? (
            <CommandButton
              action={cancelWithdrawalAction}
              hidden={{ withdrawal_id: open.id }}
              label={t('cancel.label')}
              pending={t('cancel.pending')}
              variant="secondary"
              confirm={{ question: t('cancel.question'), yes: t('cancel.label'), no: tc('goBack') }}
            />
          ) : null}
        </Card>
      ) : null}
      <Card title={t('request.title')}>
        {why === null && method !== null ? (
          <WithdrawForm
            methodId={method.id}
            requests={mine.items.length}
            freshKey={randomUUID()}
            hint={t('request.hint', { minimum: formatAmount(mine.minimum), available: formatAmount(mine.available) })}
          />
        ) : why !== null ? (
          <p className="text-body max-w-[65ch]">
            {why === 'below'
              ? t('why.below', { minimum: formatAmount(mine.minimum) })
              : why === 'waiting' && method !== null
                ? t('why.waiting', { when: formatDateTime(method.usable_from, locale) })
                : t(`why.${why as Exclude<typeof why, 'below' | 'waiting'>}`)}
          </p>
        ) : null}
      </Card>
      <Card
        title={t('method.title')}
        lead={simulated ? t('method.simulatedLead') : undefined}
        action={method ? <StatusChip tone={method.verified ? 'ok' : 'wait'}>{t(method.verified ? 'method.verified' : 'method.unverified')}</StatusChip> : undefined}
      >
        {mine.refused ? (
          <Alert tone="no">
            {t('method.refused')} <bdi>{mine.refused.note}</bdi>
          </Alert>
        ) : null}
        {method ? <DefinitionList columns={2} items={[{ label: t('method.holder'), value: <FreeText text={method.holder_name} /> }, { label: t('method.kindLabel'), value: t(`method.kind.${method.kind}`) }]} /> : null}
        {!mine.approved || open ? null : !context.mfa_enrolled ? (
          <ReauthNote next="/clipper/withdrawals" enrolled={false} />
        ) : (
          <>
            <ReauthNote next="/clipper/withdrawals" />
            {method ? (
              <Fold summary={t('method.replaceOpen')}>
                <p className="text-small text-muted">{t('method.replaceNote', { hours: mine.change_delay_hours })}</p>
                {methodForm}
              </Fold>
            ) : (
              methodForm
            )}
          </>
        )}
      </Card>
      {past.length > 0 ? (
        <Card title={t('past')}>
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {past.map((item) => (
              <li key={item.id} className="flex min-w-0 flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <div>
                  <StatusChip tone={withdrawalTone[item.status]}>{t(`status.${item.status}`)}</StatusChip>
                </div>
                {facts(item)}
              </li>
            ))}
          </ul>
          <p className="text-small border-t border-line-soft pt-4">
            {t('paidTotal')} {amount(mine.paid)}
          </p>
        </Card>
      ) : open ? null : (
        <EmptyState icon="wallet" title={t('empty')} body={t('emptyBody')} />
      )}
    </PanelShell>
  );
}
