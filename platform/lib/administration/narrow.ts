import { campaignStatuses, clipperStatuses, participantStatuses, platforms } from '@/lib/campaigns/vocabulary';
import { clipStatuses } from '@/lib/clips/vocabulary';
import { totalFigureOf } from '@/lib/results/narrow';
import { shaped, type Fields } from '@/lib/shape';
import { queueNames } from './vocabulary';

/**
 * What the readers of 0024 answer the agency, looked at value by value (lib/shape.ts).
 *
 * Pure: the loaders of lib/administration use them, and so may a test.
 */

type Shape<F extends (value: unknown) => unknown> = NonNullable<ReturnType<F>>;

const title = (from: Fields) => ({ title_ar: from.text('title_ar'), title_en: from.textOrNull('title_en') });

const queueOf = shaped((from) => ({ queue: from.one('queue', queueNames), count: from.count('count'), since: from.textOrNull('since') }));
export type Queue = Shape<typeof queueOf>;

const runningOf = shaped((from) => ({
  id: from.text('id'),
  code: from.text('code'),
  ...title(from),
  client_ar: from.text('client_ar'),
  client_en: from.textOrNull('client_en'),
  status: from.one('status', campaignStatuses),
  ends_at: from.textOrNull('ends_at'),
  manager_name: from.textOrNull('manager_name'),
  budget: from.count('budget'),
  spent: from.count('spent'),
  reserved: from.count('reserved'),
  remaining: from.count('remaining'),
  is_simulated: from.flag('is_simulated'),
}));
export type RunningCampaign = Shape<typeof runningOf>;

const listOrNull = <T>(value: unknown, read: (entry: unknown) => T | null): T[] | null =>
  Array.isArray(value) ? value.flatMap((entry: unknown) => read(entry) ?? []) : null;

/** The answer of `operations_overview()`. `daily` and `running` are null for a role they are not for. */
export const operationsOf = shaped((from) => ({
  queues: from.list('queues', queueOf),
  daily: from.partOrNull('daily', (value) => listOrNull(value, shaped((day) => ({ day: day.text('day'), clips: day.count('clips') })))),
  running: from.partOrNull('running', (value) => listOrNull(value, runningOf)),
}));
export type Operations = Shape<typeof operationsOf>;

/** The answer of `clipper_file()`. */
export const clipperFileOf = shaped((from) => ({
  clipper: from.part(
    'clipper',
    shaped((c) => ({
      id: c.text('id'),
      display_name: c.text('display_name'),
      full_name: c.text('full_name'),
      email: c.text('email'),
      phone: c.textOrNull('phone'),
      country: c.textOrNull('country'),
      city: c.textOrNull('city'),
      bio: c.textOrNull('bio'),
      status: c.one('status', clipperStatuses),
      reason: c.textOrNull('reason'),
      approved_at: c.textOrNull('approved_at'),
      approved_by_name: c.textOrNull('approved_by_name'),
      created_at: c.text('created_at'),
    })),
  ),
  money: from.part('money', shaped((m) => ({ available: m.count('available'), pending: m.count('pending'), paid: m.count('paid'), is_simulated: m.flag('is_simulated') }))),
  views: from.part('views', totalFigureOf),
  clips: from.part(
    'clips',
    shaped((k) => ({
      total: k.count('total'),
      approved: k.count('approved'),
      waiting: k.count('waiting'),
      rejected: k.count('rejected'),
      suspended: k.count('suspended'),
      reversed: k.count('reversed'),
    })),
  ),
  flags: from.partOrNull('flags', shaped((f) => ({ open: f.count('open'), confirmed: f.count('confirmed') }))),
  accounts: from.list(
    'accounts',
    shaped((a) => ({ id: a.text('id'), platform: a.one('platform', platforms), handle: a.text('handle'), verified: a.flag('verified'), profile_url: a.textOrNull('profile_url') })),
  ),
  campaigns: from.list(
    'campaigns',
    shaped((c) => ({
      id: c.text('id'),
      code: c.text('code'),
      ...title(c),
      status: c.one('status', campaignStatuses),
      joined_at: c.text('joined_at'),
      participation: c.one('participation', participantStatuses),
      clips: c.count('clips'),
    })),
  ),
  recent: from.list(
    'recent',
    shaped((k) => ({
      id: k.text('id'),
      platform: k.one('platform', platforms),
      status: k.one('status', clipStatuses),
      submitted_at: k.text('submitted_at'),
      campaign_code: k.text('campaign_code'),
      campaign_title_ar: k.text('campaign_title_ar'),
      campaign_title_en: k.textOrNull('campaign_title_en'),
    })),
  ),
  history: from.list('history', shaped((h) => ({ at: h.text('at'), action: h.text('action'), actor_name: h.textOrNull('actor_name'), note: h.textOrNull('note') }))),
  can: from.part('can', shaped((c) => ({ manage: c.flag('manage'), unban: c.flag('unban') }))),
}));
export type ClipperFile = Shape<typeof clipperFileOf>;

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

/** A row of `audit_entries()`. */
export const auditEntryOf = shaped((from) => ({
  id: from.count('id'),
  at: from.text('at'),
  actor_id: from.textOrNull('actor_id'),
  actor_name: from.textOrNull('actor_name'),
  actor_role: from.textOrNull('actor_role'),
  action: from.text('action'),
  entity: from.text('entity'),
  entity_id: from.textOrNull('entity_id'),
  before: from.partOrNull('before', record),
  after: from.partOrNull('after', record),
  ip: from.textOrNull('ip'),
}));
export type AuditEntry = Shape<typeof auditEntryOf>;

/** What an entry changed, name by name: only what differs when there is a before and an after. */
export function changesOf({ before, after }: Pick<AuditEntry, 'before' | 'after'>): { name: string; before: string | null; after: string | null }[] {
  const write = (value: unknown): string | null => (value === undefined || value === null ? null : typeof value === 'string' ? value : JSON.stringify(value));
  const names = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])];
  return names
    .map((name) => ({ name, before: write(before?.[name]), after: write(after?.[name]) }))
    .filter((change) => (change.before !== null || change.after !== null) && (before === null || after === null || change.before !== change.after || change.name === 'key'));
}

/** A row of `settings_list()`. The value is read by the screen, setting by setting. */
export interface Setting {
  key: string;
  value: unknown;
  /** Null where the setting is not changed on the screen. */
  rule: { min: number | null; max: number | null } | null;
  updated_at: string | null;
  updated_by_name: string | null;
}
export function settingOf(row: unknown): Setting | null {
  const from = record(row);
  if (!from || typeof from.key !== 'string') return null;
  const rule = record(from.rule);
  const figure = (value: unknown) => (typeof value === 'number' ? value : null);
  const word = (value: unknown) => (typeof value === 'string' ? value : null);
  return {
    key: from.key,
    value: from.value ?? null,
    rule: rule && { min: figure(rule.min), max: figure(rule.max) },
    updated_at: word(from.updated_at),
    updated_by_name: word(from.updated_by_name),
  };
}
