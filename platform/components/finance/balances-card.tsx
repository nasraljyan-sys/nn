import { getTranslations } from 'next-intl/server';
import { reconcileAction } from '@/lib/finance/actions';
import type { LedgerOverview } from '@/lib/finance/narrow';
import type { AccountKind } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount, formatCount } from '@/lib/money';
import { CommandButton } from '@/components/campaigns/command-button';
import { surfaceClass } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { StatusChip } from '@/components/ui/status-chip';

/** Whose money each account holds. What stands outside the system is not in it. */
const groups = [
  { key: 'clients', accounts: ['client_funding', 'campaign_budget', 'campaign_reserved', 'client_refundable'], swatch: 'bg-blue-600', bar: 'fill-blue-600' },
  { key: 'clippers', accounts: ['clipper_pending', 'clipper_available', 'clipper_withdrawing', 'payout_clearing'], swatch: 'bg-blue-300', bar: 'fill-blue-300' },
  { key: 'agency', accounts: ['agency_fees', 'vat_payable', 'adjustments'], swatch: 'bg-ink', bar: 'fill-ink' },
] as const satisfies readonly { key: string; accounts: readonly AccountKind[]; swatch: string; bar: string }[];

/** Keeps the sign of a negative figure before it inside an Arabic sentence. */
const ltr = (figure: string) => `\u2066${figure}\u2069`;

/** Figures run left to right in both languages, so their decimals line up; the headings follow them. */
const cell = 'num py-1 ps-3 text-end align-baseline text-[15px] font-bold';

/**
 * Where all the money stands now, as an accountant reads it: a credit goes up, a debit goes
 * down, and the two columns end on the same figure (0005). Beside the title, what the last
 * check found; under the table, the check itself.
 */
export async function BalancesCard({ overview, locale }: { overview: LedgerOverview; locale: Locale }) {
  const t = await getTranslations('adminLedger');
  const { balances, last_run: run } = overview;
  const accounts: AccountKind[] = ['external', ...groups.flatMap((group) => group.accounts)];
  const side = (which: 'debit' | 'credit') => accounts.reduce((sum, account) => sum + (which === 'debit' ? Math.max(0, -balances[account]) : Math.max(0, balances[account])), 0);
  const shares = groups.map((group) => group.accounts.reduce<number>((sum, account) => sum + balances[account], 0));
  const whole = Math.max(1, shares.reduce((sum, share) => sum + Math.max(0, share), 0));
  // Each part starts where the ones before it end; the gap between two is a hair of the card's white.
  const parts = shares.map((share, index) => ({ x: (shares.slice(0, index).reduce((sum, before) => sum + Math.max(0, before), 0) / whole) * 100, width: (Math.max(0, share) / whole) * 100 }));

  const line = (account: AccountKind) => {
    const balance = balances[account];
    return (
      <tr key={account}>
        <th scope="row" className="text-small py-1 text-start align-baseline font-normal">
          {t(`accounts.${account}`)}
        </th>
        <td className={cell}>{balance < 0 ? formatAmount(-balance) : null}</td>
        <td className={cell}>{balance >= 0 ? formatAmount(balance) : null}</td>
      </tr>
    );
  };
  const problems = run?.problems ?? [];
  return (
    <section className={`${surfaceClass} flex flex-col`}>
      <div className="flex flex-col gap-3 p-4 pb-2 md:p-5 md:pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="t-h4 flex flex-wrap items-center gap-2">
            {t('balances')}
            {overview.is_simulated ? <SimulatedChip /> : null}
          </h2>
          <StatusChip tone={run === null ? 'mute' : run.ok ? 'ok' : 'no'}>{t(run === null ? 'check.never' : run.ok ? 'check.ok' : 'check.wrong', { count: problems.length, shown: formatCount(problems.length) })}</StatusChip>
        </div>
        {problems.length > 0 ? (
          <ul className="flex min-w-0 flex-col gap-2 rounded-control bg-no-bg px-3.5 py-3 text-no-fg">
            {problems.map((problem, index) => (
              <li key={`${problem.problem}-${problem.ref ?? index}`} className="text-label min-w-0">
                <p className="font-semibold">{t(`problems.${problem.problem}`)}</p>
                <p>{t('check.figures', { expected: ltr(formatAmount(problem.expected)), actual: ltr(formatAmount(problem.actual)) })}</p>
                {problem.ref ? (
                  <p className="text-micro [overflow-wrap:anywhere]">
                    <bdi dir="ltr">{problem.ref}</bdi>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {/* A drawing of the same figures the table writes out. */}
        <svg aria-hidden="true" viewBox="0 0 100 8" preserveAspectRatio="none" className="block h-2 w-full overflow-hidden rounded-full bg-line rtl:-scale-x-100">
          {parts.map((part, index) => (
            <rect key={groups[index]!.key} x={part.x + (index > 0 && part.width > 1 ? 0.6 : 0)} y="0" height="8" width={Math.max(0, part.width - (index > 0 && part.width > 1 ? 0.6 : 0))} className={groups[index]!.bar} />
          ))}
        </svg>
      </div>
      <div className="px-4 md:px-5">
        <table className="w-full border-collapse">
          <caption className="sr-only">{t('balancesLead')}</caption>
          <thead>
            <tr className="text-micro border-b border-line text-muted">
              <th scope="col" className="py-2 text-start font-medium">
                {t('account')}
              </th>
              <th scope="col" className="py-2 text-end font-medium rtl:text-start">
                {t('debit')}
              </th>
              <th scope="col" className="py-2 text-end font-medium rtl:text-start">
                {t('credit')}
              </th>
            </tr>
          </thead>
          <tbody className="border-b border-line-soft">{line('external')}</tbody>
          {groups.map((group, index) => (
            <tbody key={group.key} className="border-b border-line-soft">
              <tr className="text-micro text-muted">
                <th scope="rowgroup" colSpan={2} className="pt-2.5 pb-0.5 text-start font-semibold">
                  <span aria-hidden="true" className={`me-2 inline-block size-2 rounded-[2px] ${group.swatch}`} />
                  {t(`groups.${group.key}`)}
                </th>
                <td className="num pt-2.5 pb-0.5 ps-3 text-end">{formatAmount(shares[index]!)}</td>
              </tr>
              {group.accounts.map(line)}
            </tbody>
          ))}
          <tfoot>
            <tr className="border-t-2 border-ink">
              <th scope="row" className="text-small py-3 text-start font-bold">
                {t('sum')}
              </th>
              <td className="num py-3 ps-3 text-end text-[15px] font-extrabold">{formatAmount(side('debit'))}</td>
              <td className="num py-3 ps-3 text-end text-[15px] font-extrabold">{formatAmount(side('credit'))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="flex flex-col gap-3 border-t border-line-soft px-4 py-4 md:px-5">
        <p className="text-label text-muted">
          {run === null ? null : `${t('check.at', { when: formatDateTime(run.at, locale) })}. `}
          {t('check.what')}
        </p>
        <CommandButton action={reconcileAction} hidden={{}} label={t('check.run')} pending={t('check.running')} variant="secondary" />
      </div>
    </section>
  );
}
