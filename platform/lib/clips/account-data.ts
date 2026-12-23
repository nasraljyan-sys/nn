import 'server-only';
import { dataOf, known } from '@/lib/campaigns/read';
import { createClient } from '@/lib/supabase/server';
import { myAccountOf, queuedAccountOf } from './narrow';
import type { MyAccount, QueuedAccount } from './types';

/**
 * What the account pages read, through the person's own session and only through the two
 * readers made for it: the table `social_accounts` does not give out who checked an account,
 * when, or with which note. Someone a reader is not for gets an empty list.
 */

/** The clipper's own accounts, first added first, whatever their standing. */
export async function myAccounts(): Promise<MyAccount[]> {
  const supabase = await createClient();
  return known((dataOf('social accounts', await supabase.rpc('my_social_accounts')) ?? []).map(myAccountOf));
}

/** The accounts waiting for a check, longest waiting first. The reader stops at 200: at that length there may be more. */
export async function accountsQueue(): Promise<QueuedAccount[]> {
  const supabase = await createClient();
  return known((dataOf('accounts to check', await supabase.rpc('social_accounts_queue')) ?? []).map(queuedAccountOf));
}
