import { shaped } from '@/lib/shape';

/** What stands in the way of erasing an account (`internal.erasure_blocks`, 0031), and the two answers about it. Pure: no server import. */

export const erasureBlocks = ['balance', 'withdrawal', 'appeal', 'campaign', 'client', 'staff'] as const;
export type ErasureBlock = (typeof erasureBlocks)[number];
const blockOf = (value: unknown): ErasureBlock | null => erasureBlocks.find((word) => word === value) ?? null;

export const myErasureOf = shaped((from) => ({ requested_at: from.textOrNull('requested_at'), blocks: from.list('blocks', blockOf) }));
export type MyErasure = NonNullable<ReturnType<typeof myErasureOf>>;

export const erasureRequestOf = shaped((from) => ({
  request_id: from.text('request_id'),
  user_id: from.text('user_id'),
  full_name: from.text('full_name'),
  email: from.textOrNull('email'),
  clipper: from.flag('clipper'),
  clients: from.list('clients', (value) => (typeof value === 'string' ? value : null)),
  status: from.one('status', ['waiting', 'done'] as const),
  requested_at: from.text('requested_at'),
  closed_at: from.textOrNull('closed_at'),
  login_closed: from.flag('login_closed'),
  blocks: from.list('blocks', blockOf),
}));
export type ErasureRequest = NonNullable<ReturnType<typeof erasureRequestOf>>;
