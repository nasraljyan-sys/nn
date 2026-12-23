import { getTranslations } from 'next-intl/server';
import { banClipperAction, unbanClipperAction } from '@/lib/administration/actions';
import type { ClipperFile } from '@/lib/administration/narrow';
import { reinstateClipperAction, suspendClipperAction } from '@/lib/campaigns/people-actions';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Step } from '@/components/admin-campaigns/step';
import { Card } from '@/components/ui/card';

/** A clipper's standing: suspending for now, banning for good, and undoing either (BR-8.4). Undoing a ban is the owner's. */
export async function StandingActions({ file }: { file: ClipperFile }) {
  const { clipper, can } = file;
  const { status } = clipper;
  const suspendable = can.manage && status === 'approved';
  const reinstatable = can.manage && status === 'suspended';
  const unbannable = can.unban && status === 'banned';
  if (!suspendable && !reinstatable && !unbannable) return null;
  const t = await getTranslations('adminClipper.standing');
  const ts = await getTranslations('adminClippers.suspend');
  const hidden = { clipper_id: clipper.id };
  const person = { person: clipper.display_name, name: (chunks: React.ReactNode) => <bdi className="font-semibold text-ink">{chunks}</bdi> };
  return (
    <Card title={t('title')}>
      {suspendable ? (
        <Step title={ts('suspend')} lead={t('suspendLead')}>
          <div>
            <ReasonDialog
              trigger={ts('suspend')}
              title={ts('title')}
              body={<p>{ts.rich('body', person)}</p>}
              reasonLabel={ts('reason')}
              reasonHint={ts('hint')}
              confirm={ts('yes')}
              pending={ts('pending')}
              cancel={ts('no')}
              action={suspendClipperAction}
              hidden={hidden}
            />
          </div>
        </Step>
      ) : null}
      {reinstatable ? (
        <Step title={ts('reinstate')} lead={t('reinstateLead')}>
          <CommandButton
            action={reinstateClipperAction}
            hidden={hidden}
            label={ts('reinstate')}
            pending={ts('reinstating')}
            variant="secondary"
            confirm={{ question: ts('reinstateAsk'), yes: ts('reinstate'), no: ts('reinstateNo') }}
          />
        </Step>
      ) : null}
      {suspendable || reinstatable ? (
        <Step title={t('ban')} lead={t('banLead')}>
          <div>
            <ReasonDialog
              trigger={t('ban')}
              tone="danger"
              title={t('banTitle')}
              body={<p>{t.rich('banBody', person)}</p>}
              reasonLabel={t('banReason')}
              reasonHint={ts('hint')}
              confirm={t('banYes')}
              pending={t('banning')}
              cancel={ts('no')}
              action={banClipperAction}
              hidden={hidden}
            />
          </div>
        </Step>
      ) : null}
      {unbannable ? (
        <Step title={t('unban')} lead={t('unbanLead')}>
          <div>
            <ReasonDialog
              trigger={t('unban')}
              title={t('unbanTitle')}
              body={<p>{t.rich('unbanBody', person)}</p>}
              reasonLabel={t('unbanReason')}
              reasonHint={t('unbanHint')}
              confirm={t('unbanYes')}
              pending={t('unbanning')}
              cancel={ts('no')}
              action={unbanClipperAction}
              hidden={hidden}
            />
          </div>
        </Step>
      ) : null}
    </Card>
  );
}
