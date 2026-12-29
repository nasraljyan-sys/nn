import { getTranslations } from 'next-intl/server';
import { setClientStatusAction } from '@/lib/campaigns/people-actions';
import type { ClientRow } from '@/lib/campaigns/types';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Card } from '@/components/ui/card';

/** Putting a client on hold and lifting the hold, each with what it changes for the client's people. */
export async function ClientState({ client }: { client: Pick<ClientRow, 'id' | 'status'> }) {
  const t = await getTranslations('adminClients.state');
  const active = client.status === 'active';
  return (
    <section id="state" className="scroll-mt-24">
      <Card title={t('title')}>
        <p className="text-small max-w-[65ch] text-muted">{t(active ? 'activeLead' : 'suspendedLead')}</p>
        {active ? (
          <div>
            <ReasonDialog
              trigger={t('suspend')}
              tone="danger"
              title={t('suspendTitle')}
              body={
                <>
                  <p>{t('suspendAccess')}</p>
                  <p>{t('suspendCampaigns')}</p>
                </>
              }
              reasonLabel={t('suspendReason')}
              reasonHint={t('suspendHint')}
              confirm={t('suspend')}
              pending={t('suspending')}
              cancel={t('suspendNo')}
              action={setClientStatusAction}
              hidden={{ org_id: client.id, status: 'suspended' }}
            />
          </div>
        ) : (
          <CommandButton
            action={setClientStatusAction}
            hidden={{ org_id: client.id, status: 'active' }}
            label={t('activate')}
            pending={t('activating')}
            confirm={{ question: t('activateAsk'), yes: t('activate'), no: t('activateNo') }}
          />
        )}
      </Card>
    </section>
  );
}
