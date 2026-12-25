import { getTranslations } from 'next-intl/server';
import { cancelErasureAction, requestErasureAction } from '@/lib/account/actions';
import type { MyErasure } from '@/lib/account/narrow';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { ActionButton } from '@/components/ui/action-button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';

/** Asking to be erased (BR §10): what goes, what stays, and what must be finished first. */
export async function EraseCard({ erasure, locale }: { erasure: MyErasure; locale: Locale }) {
  const t = await getTranslations('account');
  return (
    <section id="erase" className="scroll-mt-24">
      <Card title={t('erase.title')}>
        <p className="text-small max-w-[60ch] text-muted">{erasure.requested_at === null ? t('erase.lead') : t('erase.waiting', { when: formatDateTime(erasure.requested_at, locale) })}</p>
        {erasure.blocks.length > 0 ? (
          <div className="text-small flex flex-col gap-1.5 rounded-control bg-wait-bg px-4 py-3">
            <p className="flex items-start gap-2 font-semibold text-wait-fg">
              <Icon name="alert" className="mt-0.5 size-4.5 shrink-0" />
              {t('erase.blocks')}
            </p>
            <ul className="list-disc ps-9">
              {erasure.blocks.map((block) => (
                <li key={block}>{t(`erase.block.${block}`)}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {erasure.requested_at === null ? (
          <ActionButton key="ask" action={requestErasureAction} label={t('erase.ask')} pending={t('erase.sending')} variant="danger" confirm={{ question: t('erase.question'), yes: t('erase.yes'), no: t('cancel') }} />
        ) : (
          <ActionButton key="cancel" action={cancelErasureAction} label={t('erase.cancel')} pending={t('erase.cancelling')} />
        )}
      </Card>
    </section>
  );
}
