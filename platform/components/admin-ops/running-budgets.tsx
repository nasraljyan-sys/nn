import { getTranslations } from 'next-intl/server';
import type { Operations } from '@/lib/administration/narrow';
import { formatDate, formatPercent } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount, formatCount } from '@/lib/money';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { BudgetBar } from '@/components/ui/budget-bar';
import { SimulatedChip } from '@/components/ui/chips';
import { SideHead } from './side-head';

/** How much of a budget is gone or held, of a hundred. A figure for the eye: no money is worked out from it. */
export const usedPercent = ({ spent, reserved, budget }: { spent: number; reserved: number; budget: number }) => (budget > 0 ? Math.min(100, Math.round(((spent + reserved) / budget) * 100)) : 0);

/** The database gives this many, those that end soonest (`operations_overview`). */
const shownAtMost = 8;

/** The campaigns that run now, those whose budget is nearest its end first: who for, what is left, and until when. */
export async function RunningBudgets({ campaigns, locale }: { campaigns: NonNullable<Operations['running']>; locale: Locale }) {
  const t = await getTranslations('adminHome.running');
  const tc = await getTranslations('common');
  const everySimulated = campaigns.length > 0 && campaigns.every((campaign) => campaign.is_simulated);
  const nearest = [...campaigns].sort((a, b) => usedPercent(b) - usedPercent(a));
  return (
    <section className="flex min-w-0 flex-col gap-1">
      <SideHead title={t('title')} mark={everySimulated ? <SimulatedChip /> : null} link={{ href: '/admin/campaigns?status=active', label: t('all') }} />
      {nearest.length > 0 ? (
        <ul className="flex min-w-0 flex-col divide-y divide-line border-t border-line">
          {nearest.map((campaign) => {
            const used = usedPercent(campaign);
            return (
              <li key={campaign.id} className="relative flex min-w-0 flex-col gap-1.5 py-3">
                <div className="flex min-w-0 items-baseline justify-between gap-3">
                  {/* The whole block opens the campaign; the link is its title. */}
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <Link href={`/admin/campaigns/${campaign.id}`} className="text-small min-w-0 py-0.5 font-semibold underline-offset-4 [overflow-wrap:anywhere] after:absolute after:inset-0 hover:underline">
                      <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
                    </Link>
                    {campaign.status === 'active' ? null : <CampaignStatusChip status={campaign.status} />}
                  </span>
                  <span className="num shrink-0 text-[15px] font-extrabold" aria-label={t('share', { percent: formatPercent(used, locale) })} role="img">
                    {formatPercent(used, locale)}
                  </span>
                </div>
                <BudgetBar compact spent={campaign.spent} reserved={campaign.reserved} total={campaign.budget} currency="" labels={{ spent: '', reserved: '', remaining: '' }} />
                <p className="text-label flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-muted">
                  <span>
                    {t.rich('left', {
                      amount: () => <span className="num text-[15px] font-extrabold text-ink">{formatAmount(campaign.remaining)}</span>,
                      total: () => (
                        <span className="whitespace-nowrap">
                          <span className="num">{formatAmount(campaign.budget)}</span> {tc('currency')}
                        </span>
                      ),
                    })}
                  </span>
                  {campaign.is_simulated && !everySimulated ? <SimulatedChip /> : null}
                </p>
                {campaign.spent + campaign.reserved > 0 ? (
                  <p className="text-micro text-muted">
                    {t.rich('used', {
                      spent: () => <span className="num">{formatAmount(campaign.spent)}</span>,
                      reserved: () => <span className="num">{formatAmount(campaign.reserved)}</span>,
                    })}
                  </p>
                ) : null}
                <p className="text-micro [overflow-wrap:anywhere] text-muted">
                  <LocalText ar={campaign.client_ar} en={campaign.client_en} locale={locale} />
                  {campaign.ends_at ? ` · ${t('ends', { when: formatDate(campaign.ends_at, locale) })}` : ''}
                  {' · '}
                  {campaign.manager_name ? t('manager', { name: campaign.manager_name }) : t('noManager')}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-small border-t border-line pt-3 text-muted">{t('none')}</p>
      )}
      {nearest.length >= shownAtMost ? <p className="text-micro border-t border-line pt-2.5 text-muted">{t('most', { shown: formatCount(shownAtMost) })}</p> : null}
    </section>
  );
}
