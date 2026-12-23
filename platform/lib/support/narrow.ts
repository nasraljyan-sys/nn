import { shaped } from '@/lib/shape';
import { audiences, categoryList, ticketStatuses } from './vocabulary';

/** What the support readers of 0028 answer, looked at value by value (lib/shape.ts). Pure. */

type Shape<F extends (value: unknown) => unknown> = NonNullable<ReturnType<F>>;

export const myTicketOf = shaped((from) => ({
  ticket_id: from.text('ticket_id'),
  subject: from.text('subject'),
  category: from.oneOrNull('category', categoryList),
  status: from.one('status', ticketStatuses),
  last_at: from.text('last_at'),
  last_from_agency: from.flag('last_from_agency'),
}));
export type MyTicket = Shape<typeof myTicketOf>;

export const queuedTicketOf = shaped((from) => ({
  ticket_id: from.text('ticket_id'),
  subject: from.text('subject'),
  category: from.oneOrNull('category', categoryList),
  status: from.one('status', ticketStatuses),
  writer_name: from.text('writer_name'),
  client_ar: from.textOrNull('client_ar'),
  client_en: from.textOrNull('client_en'),
  assigned_name: from.textOrNull('assigned_name'),
  assigned_to_me: from.flag('assigned_to_me'),
  waiting_since: from.textOrNull('waiting_since'),
  last_at: from.text('last_at'),
}));
export type QueuedTicket = Shape<typeof queuedTicketOf>;

const messageOf = shaped((from) => ({
  id: from.text('id'),
  body: from.text('body'),
  at: from.text('at'),
  internal: from.flag('internal'),
  from_agency: from.flag('from_agency'),
  mine: from.flag('mine'),
  author: from.textOrNull('author'),
}));
export type TicketMessage = Shape<typeof messageOf>;

/** The answer of `ticket_detail()`. `agency` is there for the agency's side only. */
export const ticketOf = shaped((from) => ({
  id: from.text('id'),
  subject: from.text('subject'),
  category: from.oneOrNull('category', categoryList),
  status: from.one('status', ticketStatuses),
  org_id: from.textOrNull('org_id'),
  created_at: from.text('created_at'),
  campaign: from.partOrNull('campaign', shaped((c) => ({ id: c.text('id'), code: c.text('code'), title_ar: c.text('title_ar'), title_en: c.textOrNull('title_en') }))),
  messages: from.list('messages', messageOf),
  agency: from.partOrNull(
    'agency',
    shaped((a) => ({
      writer_id: a.text('writer_id'),
      writer: a.text('writer'),
      is_clipper: a.flag('is_clipper'),
      client_ar: a.textOrNull('client_ar'),
      client_en: a.textOrNull('client_en'),
      assigned_to: a.textOrNull('assigned_to'),
      assigned_name: a.textOrNull('assigned_name'),
    })),
  ),
}));
export type Ticket = Shape<typeof ticketOf>;

export const articleOf = shaped((from) => ({
  id: from.text('id'),
  slug: from.text('slug'),
  title_ar: from.text('title_ar'),
  title_en: from.textOrNull('title_en'),
  body_ar: from.text('body_ar'),
  body_en: from.textOrNull('body_en'),
  audience: from.one('audience', audiences),
  published: from.flag('published'),
  sort: from.count('sort'),
  updated_at: from.text('updated_at'),
}));
export type Article = Shape<typeof articleOf>;
