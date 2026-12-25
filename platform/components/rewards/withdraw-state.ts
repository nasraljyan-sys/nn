import type { MyWithdrawal, MyWithdrawals } from '@/lib/finance/narrow';

/** The one request that is not finished yet: another is not taken before it is paid, refused or cancelled. */
export const openRequestOf = ({ items }: Pick<MyWithdrawals, 'items'>): MyWithdrawal | undefined => items.find(({ status }) => status === 'requested' || status === 'approved');

export type WhyNot = 'hold' | 'open' | 'frozen' | 'noMethod' | 'unverified' | 'waiting' | 'below';

/** Why a request cannot be sent now, when that is known before asking; everything else is the server's answer. */
export function whyNotWithdraw(mine: MyWithdrawals, now: Date): WhyNot | null {
  if (!mine.approved) return 'hold';
  if (openRequestOf(mine)) return 'open';
  if (mine.frozen) return 'frozen';
  if (mine.method === null) return 'noMethod';
  if (!mine.method.verified) return 'unverified';
  if (new Date(mine.method.usable_from) > now) return 'waiting';
  return mine.available < mine.minimum || mine.available === 0 ? 'below' : null;
}
