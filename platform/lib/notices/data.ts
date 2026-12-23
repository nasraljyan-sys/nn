import 'server-only';
import { cache } from 'react';
import type { Panel } from '@/lib/auth/context';
import { dataOf, known } from '@/lib/campaigns/read';
import type { Page } from '@/lib/campaigns/types';
import { shaped } from '@/lib/shape';
import { createClient } from '@/lib/supabase/server';
import { channels, eventKinds, eventPanels, type Channel, type EventKind, type OwnText } from './vocabulary';

/** A person's own notifications, and the owner's texts for them, through the readers of 0028. */

const PAGE = 25;

const noticeOf = shaped((from) => ({
  id: from.text('id'),
  title_ar: from.text('title_ar'),
  title_en: from.textOrNull('title_en'),
  body_ar: from.textOrNull('body_ar'),
  body_en: from.textOrNull('body_en'),
  link: from.textOrNull('link'),
  read_at: from.textOrNull('read_at'),
  created_at: from.text('created_at'),
}));
export type Notice = NonNullable<ReturnType<typeof noticeOf>>;

export async function myNotices(panel: Panel, { unread, page }: { unread: boolean; page: number }): Promise<Page<Notice>> {
  const supabase = await createClient();
  const rows = dataOf('notifications', await supabase.rpc('my_notifications', { p_panel: panel, p_unread: unread, p_page: page })) ?? [];
  return { rows: known(rows.slice(0, PAGE).map(noticeOf)), page, hasPrevious: page > 1, hasNext: rows.length > PAGE };
}

/** How many are unread in each panel. Every dashboard page shows it, so a failure is a missing figure, not a failed page. */
export const myUnread = cache(async (): Promise<Partial<Record<Panel, number>>> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('my_unread');
  if (error) {
    console.error('unread notifications not counted', error.message);
    return {};
  }
  const read = shaped((from) => ({ admin: from.countOrNull('admin') ?? 0, brand: from.countOrNull('brand') ?? 0, clipper: from.countOrNull('clipper') ?? 0 }));
  return read(data) ?? {};
});

const templateRowOf = shaped((from) => ({
  kind: from.one('kind', eventKinds),
  panel: from.one('panel', eventPanels),
  has_code: from.flag('has_code'),
  channel: from.oneOrNull('channel', channels),
  subject_ar: from.textOrNull('subject_ar'),
  subject_en: from.textOrNull('subject_en'),
  body_ar: from.textOrNull('body_ar'),
  body_en: from.textOrNull('body_en'),
  active: from.flagOrNull('active'),
}));
export interface EventTexts {
  kind: EventKind;
  panel: (typeof eventPanels)[number];
  has_code: boolean;
  texts: Partial<Record<Channel, OwnText>>;
}

/** Every event with the texts the owner wrote for it, in the database's order. */
export async function eventTexts(): Promise<EventTexts[]> {
  const supabase = await createClient();
  const events = new Map<EventKind, EventTexts>();
  for (const row of known((dataOf('notification texts', await supabase.rpc('notification_templates_list')) ?? []).map(templateRowOf))) {
    const event = events.get(row.kind) ?? { kind: row.kind, panel: row.panel, has_code: row.has_code, texts: {} };
    if (row.channel && row.subject_ar) event.texts[row.channel] = { subject_ar: row.subject_ar, subject_en: row.subject_en, body_ar: row.body_ar, body_en: row.body_en, active: row.active ?? true };
    events.set(row.kind, event);
  }
  return [...events.values()];
}
