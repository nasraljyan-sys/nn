import 'server-only';
import { cache } from 'react';
import { dataOf, known } from '@/lib/campaigns/read';
import { reasonCodeOf } from '@/lib/clips/narrow';
import type { ReasonCode } from '@/lib/clips/types';
import { serverEnv } from '@/lib/env.server';
import { createClient } from '@/lib/supabase/server';
import { queues } from './vocabulary';
import { auditEntryOf, clipperFileOf, operationsOf, settingOf, type AuditEntry, type ClipperFile, type Operations, type Setting } from './narrow';

/**
 * What the agency reads to run itself: always through the person's own session and through
 * the readers of 0024, which answer nothing to somebody they are not for.
 */

export const operations = cache(async (): Promise<Operations | null> => {
  const supabase = await createClient();
  return operationsOf(dataOf('operations', await supabase.rpc('operations_overview')));
});

/**
 * How many wait in each section of the agency's menu, by the section's key. Every agency page
 * shows it, so a failure is a missing figure, not a failed page.
 */
export async function waitingBySection(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  try {
    for (const { queue, count } of (await operations())?.queues ?? []) {
      const section = queues[queue].href.replace(/^\/admin\/|\?.*$/g, '');
      counts[section] = (counts[section] ?? 0) + count;
    }
  } catch (error) {
    console.error('waiting work not counted', error instanceof Error ? error.message : error);
  }
  return counts;
}

/** One clipper's file, for those who look after clippers. Null for everybody else. */
export const clipperFile = cache(async (id: string): Promise<ClipperFile | null> => {
  const supabase = await createClient();
  return clipperFileOf(dataOf('clipper', await supabase.rpc('clipper_file', { p_clipper: id })));
});

/** The settings by key. Empty for anybody but the owner. */
export async function settings(): Promise<Map<string, Setting>> {
  const supabase = await createClient();
  const rows = dataOf('settings', await supabase.rpc('settings_list'));
  return new Map(known((rows ?? []).map(settingOf)).map((setting) => [setting.key, setting]));
}

/**
 * Whether notification emails leave, from what `settings` answered: the database has to put them
 * in line (`email_provider`) and this server has to have somebody to send them (MAIL_PROVIDER).
 */
export const emailsLeave = (from: ReadonlyMap<string, Setting>): boolean => {
  const inLine = from.get('email_provider')?.value ?? 'none';
  return inLine !== 'none' && serverEnv().MAIL_PROVIDER !== 'none';
};

/** Every reason a decision may carry, the inactive ones too. */
export async function allReasons(): Promise<ReasonCode[]> {
  const supabase = await createClient();
  const rows = dataOf('reasons', await supabase.from('rejection_reasons').select('code, kind, label_ar, label_en, active, sort').order('sort').order('code'));
  return known((rows ?? []).map(reasonCodeOf));
}

export interface AuditFilter {
  group?: string;
  actor?: string;
  entity?: string;
  /** ISO moments; `to` is not included. */
  from?: string;
  to?: string;
  /** The number of the last entry already seen. */
  before?: number;
}
const AUDIT_PAGE = 50;

/** Fifty entries, the newest first, and whether older ones follow. */
export async function auditEntries(filter: AuditFilter): Promise<{ rows: AuditEntry[]; older: number | null }> {
  const supabase = await createClient();
  const rows = dataOf(
    'audit log',
    await supabase.rpc('audit_entries', {
      p_group: filter.group,
      p_actor: filter.actor,
      p_entity: filter.entity,
      p_from: filter.from,
      p_to: filter.to,
      p_before: filter.before,
    }),
  );
  const shown = (rows ?? []).slice(0, AUDIT_PAGE);
  return { rows: known(shown.map(auditEntryOf)), older: (rows ?? []).length > AUDIT_PAGE ? (shown.at(-1)?.id ?? null) : null };
}

/** The people a campaign can be handed to. */
export async function campaignManagers(): Promise<{ user_id: string; full_name: string }[]> {
  const supabase = await createClient();
  return dataOf('managers', await supabase.rpc('campaign_managers')) ?? [];
}
