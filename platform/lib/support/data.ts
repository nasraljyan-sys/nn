import 'server-only';
import { cache } from 'react';
import { pageOf, rangeOf } from '@/lib/campaigns/paging';
import { dataOf, known } from '@/lib/campaigns/read';
import type { Page } from '@/lib/campaigns/types';
import { createClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/validation/campaigns';
import * as n from './narrow';
import type { Audience, TicketShow } from './vocabulary';

/** Support tickets through the readers of 0028, and articles through their own row policy. */

export async function myTickets(orgId: string | null): Promise<n.MyTicket[]> {
  const supabase = await createClient();
  return known((dataOf('tickets', await supabase.rpc('my_tickets', orgId === null ? {} : { p_org: orgId })) ?? []).map(n.myTicketOf));
}

export async function ticketsQueue({ show, mine, page }: { show: TicketShow; mine: boolean; page: number }): Promise<Page<n.QueuedTicket>> {
  const supabase = await createClient();
  const { rows, ...rest } = pageOf(dataOf('tickets', await supabase.rpc('tickets_queue', { p_show: show, p_mine: mine }).range(...rangeOf(page))) ?? [], page);
  return { ...rest, rows: known(rows.map(n.queuedTicketOf)) };
}

export async function openTickets(): Promise<number> {
  const supabase = await createClient();
  const answer = await supabase.rpc('tickets_queue', { p_show: 'open' }, { count: 'exact', head: true });
  dataOf('tickets', answer);
  return answer.count ?? 0;
}

export const ticketDetail = cache(async (id: string): Promise<n.Ticket | null> => {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  return n.ticketOf(dataOf('ticket', await supabase.rpc('ticket_detail', { p_ticket: id })));
});

export async function supportStaff(): Promise<{ user_id: string; full_name: string }[]> {
  const supabase = await createClient();
  return dataOf('support staff', await supabase.rpc('support_staff')) ?? [];
}

const fields = 'id, slug, title_ar, title_en, body_ar, body_en, audience, published, sort, updated_at';

/** The published articles of one audience. Row Level Security hides them from everyone else. */
export const articlesFor = cache(async (audience: Audience): Promise<n.Article[]> => {
  const supabase = await createClient();
  const answer = await supabase.from('learning_articles').select(fields).eq('audience', audience).eq('published', true).order('sort').order('created_at');
  return known((dataOf('articles', answer) ?? []).map(n.articleOf));
});

/** Every article, drafts included, for the team that writes them. */
export async function allArticles(): Promise<n.Article[]> {
  const supabase = await createClient();
  return known((dataOf('articles', await supabase.from('learning_articles').select(fields).order('audience').order('sort').order('created_at')) ?? []).map(n.articleOf));
}

export const article = cache(async (id: string): Promise<n.Article | null> => {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  return n.articleOf(dataOf('article', await supabase.from('learning_articles').select(fields).eq('id', id).maybeSingle()));
});
