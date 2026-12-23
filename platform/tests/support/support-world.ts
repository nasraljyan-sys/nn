import { randomUUID } from 'node:crypto';
import { stackPool } from './stack';

export interface SupportScene {
  clipperTicket: string;
  clientTicket: string;
  article: string;
  slug: string;
}

/** Two answered conversations, notifications read and unread, and a published guide for each side. */
export async function supportScene({ clipperId, clientId, orgId }: { clipperId: string; clientId: string; orgId: string }): Promise<SupportScene> {
  const db = stackPool();
  const one = async (sql: string, values: unknown[]): Promise<string> => (await db.query<{ id: string }>(sql, values)).rows[0]!.id;
  const agent = await one(
    `select m.user_id as id from public.memberships m join public.organizations o on o.id = m.org_id and o.type = 'agency' where m.user_id <> $1 and m.user_id <> $2 limit 1`,
    [clipperId, clientId],
  ).catch(() => null);
  const ticket = async (who: string, org: string | null, category: string, subject: string) => {
    const id = await one(`insert into public.support_tickets (opened_by, org_id, category, subject, status, waiting_since) values ($1, $2, $3, $4, 'pending', null) returning id`, [who, org, category, subject]);
    await db.query(`insert into public.ticket_messages (ticket_id, author_id, body, at) values ($1, $2, $3, now() - interval '2 hours')`, [id, who, 'أرسلت المقطع أمس ولم يظهر في القائمة.\nهل وصل؟']);
    if (agent) {
      await db.query(
        `insert into public.ticket_messages (ticket_id, author_id, body, internal, at) values ($1, $2, 'راجعت السجل: وصل متأخراً.', true, now() - interval '90 minutes'), ($1, $2, 'نعم وصل، وهو عند المراجعة الآن.', false, now() - interval '1 hour')`,
        [id, agent],
      );
    }
    return id;
  };
  const clipperTicket = await ticket(clipperId, null, 'clip', 'مقطع لم يظهر في القائمة');
  const clientTicket = await ticket(clientId, orgId, 'report', 'سؤال عن أرقام التقرير');
  for (const [who, link] of [[clipperId, `/clipper/support/${clipperTicket}`], [clientId, `/brand/messages/${clientTicket}`]] as const) {
    await db.query(
      `insert into public.notifications (user_id, kind, title_ar, title_en, link, read_at) values
         ($1, 'ticket.answered', 'ردّ فريق الوكالة على رسالتك', 'The agency answered your message', $2, null),
         ($1, 'ticket.answered', 'ردّ فريق الوكالة على رسالتك', 'The agency answered your message', $2, now())`,
      [who, link],
    );
  }
  const slug = `guide-${randomUUID().slice(0, 12)}`;
  const insert = `insert into public.learning_articles (slug, audience, title_ar, title_en, body_ar, body_en, published, sort) values ($1, $2, $3, $4, $5, $6, true, 1) returning id`;
  const article = await one(insert, [slug, 'clipper', 'ما الذي يُقبل من المقاطع؟', 'What gets accepted?', 'ابدأ بأقوى لحظة.\n\nالتزم بشروط الحملة.', 'Open with the strongest moment.\n\nKeep to the campaign’s rules.']);
  await one(insert, [`${slug}-b`, 'brand', 'متى يصل التقرير؟', null, 'بعد تسوية الحملة مباشرة.', null]);
  return { clipperTicket, clientTicket, article, slug };
}
