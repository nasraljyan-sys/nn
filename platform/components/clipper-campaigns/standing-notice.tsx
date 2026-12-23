import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { FreeText } from '@/components/campaigns/long-text';
import { buttonClass } from '@/components/ui/button';
import { Stage } from '@/components/ui/stage';
import type { StandingKind } from './view';

/**
 * Why no campaign is offered to somebody who is not an approved clipper, and what they can
 * do about it. It is the page's stage: there is nothing more important on the page.
 */
export async function StandingNotice({ kind, reason, kept = false }: { kind: StandingKind; reason?: string | null; /** Campaigns joined before are listed under it. */ kept?: boolean }) {
  const t = await getTranslations('clipperCampaigns.standing');
  return (
    <Stage compact titleAs="h2" title={t(`${kind}.title`)}>
      <p className="text-body max-w-[60ch] text-blue-on">{t(`${kind}.body`)}</p>
      {kind === 'suspended' && reason?.trim() ? (
        <div className="text-body flex flex-col gap-1">
          <p className="text-small font-semibold text-blue-on">{t('suspended.reason')}</p>
          <FreeText text={reason} />
        </div>
      ) : null}
      {kind === 'suspended' && kept ? <p className="text-body max-w-[60ch] text-blue-on">{t('suspended.kept')}</p> : null}
      {kind === 'missing' || kind === 'pending' || kind === 'rejected' ? (
        <div>
          <Link href="/clipper/application" className={buttonClass('on-stage')}>
            {t(`${kind}.action`)}
          </Link>
        </div>
      ) : null}
    </Stage>
  );
}
