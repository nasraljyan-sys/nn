import { getTranslations } from 'next-intl/server';
import type { CampaignRow } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';

const steps = ['request', 'review', 'agreed', 'running', 'finished', 'settled'] as const;
type Step = (typeof steps)[number];

/** Which step each state is; a cancelled campaign stays at the last one it had reached. */
const stepOf: Record<Exclude<CampaignRow['status'], 'cancelled'>, Step> = { draft: 'request', in_review: 'review', approved: 'agreed', active: 'running', paused: 'running', completed: 'finished', settled: 'settled' };

/**
 * The way every campaign goes, from the request to the settlement, and how far this one has
 * come. It stands on the dark head. The days are those the campaign itself carries; a step
 * without one says nothing.
 */
export async function CampaignPath({ campaign, reached, locale }: { campaign: Pick<CampaignRow, 'status' | 'created_at' | 'starts_at' | 'completed_at' | 'settled_at'>; /** The last state before it was cancelled. */ reached: Exclude<CampaignRow['status'], 'cancelled'>; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.page.path');
  const cancelled = campaign.status === 'cancelled';
  const at = steps.indexOf(stepOf[campaign.status === 'cancelled' ? reached : campaign.status]);
  const over = campaign.status === 'settled';
  const days: Partial<Record<Step, string | null>> = { request: campaign.created_at, running: at >= 3 ? campaign.starts_at : null, finished: campaign.completed_at, settled: campaign.settled_at };
  const shown = cancelled ? [...steps.slice(0, at + 1), 'cancelled' as const] : steps;
  return (
    <ol aria-label={t('label')} className="grid auto-cols-fr grid-flow-col gap-x-1.5 md:gap-x-2">
      {shown.map((step, index) => {
        const current = cancelled ? step === 'cancelled' : index === at;
        const done = index < at || over || (cancelled && !current);
        const day = step === 'cancelled' ? null : days[step];
        return (
          <li key={step} aria-current={current ? 'step' : undefined} className="flex min-w-0 flex-col gap-1">
            <span aria-hidden="true" className={`mb-0.5 h-1 rounded-full ${current && !over ? 'bg-surface' : done ? 'bg-blue-600' : 'bg-surface/20'}`} />
            <span className={`text-[11px] leading-tight md:text-label ${current ? 'font-bold text-surface' : 'font-medium text-blue-on'}`}>
              {t(step)}
              {done && !current ? <span className="sr-only"> ({t('done')})</span> : null}
            </span>
            {day ? <span className="text-micro text-blue-on max-md:hidden">{formatDate(day, locale)}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
