'use server';

import { localeOf, plain, runCommand } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import { redirect } from '@/lib/i18n/navigation';
import * as v from '@/lib/validation/support';

/** Support tickets and the learning centre. Who may do what is the command's to decide (0028). */

type Act = (previous: FormState, form: FormData) => Promise<FormState>;

export const openTicketAction: Act = async (_previous, form) => {
  const opened = await runCommand(form, v.ticketInput, ['org_id', 'category', 'subject', 'words'], (person, d) =>
    person.rpc('cmd_ticket_open', { p_org: d.org_id as string, p_category: d.category, p_subject: d.subject, p_body: d.words }),
  );
  if ('failure' in opened) return opened.failure;
  return redirect({ href: `${opened.input.org_id === null ? '/clipper/support' : '/brand/messages'}/${opened.answer}?done=sent`, locale: await localeOf(form) });
};

export const replyTicketAction: Act = async (_previous, form) =>
  plain(
    await runCommand(form, v.replyInput, ['ticket_id', 'words', 'internal'], (person, d) =>
      person.rpc('cmd_ticket_reply', { p_ticket: d.ticket_id, p_body: d.words, p_internal: d.internal }),
    ),
  );

export const assignTicketAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.assignInput, ['ticket_id', 'member'], (person, d) => person.rpc('cmd_ticket_assign', { p_ticket: d.ticket_id, p_member: d.member })));

export const ticketStatusAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.ticketStatusInput, ['ticket_id', 'status'], (person, d) => person.rpc('cmd_ticket_set_status', { p_ticket: d.ticket_id, p_status: d.status })));

export const saveArticleAction: Act = async (_previous, form) => {
  const saved = await runCommand(form, v.articleInput, ['article_id', 'audience', 'heading_ar', 'heading_en', 'text_ar', 'text_en', 'sort'], (person, d) =>
    person.rpc('cmd_article_save', {
      p_id: d.article_id as string,
      p_audience: d.audience,
      p_title_ar: d.heading_ar,
      p_title_en: d.heading_en as string,
      p_body_ar: d.text_ar,
      p_body_en: d.text_en as string,
      p_sort: d.sort,
    }),
  );
  if ('failure' in saved) return saved.failure;
  if (saved.input.article_id !== null) return { ok: true };
  return redirect({ href: `/admin/content/${saved.answer}?done=created`, locale: await localeOf(form) });
};

export const publishArticleAction: Act = async (_previous, form) =>
  plain(await runCommand(form, v.publishInput, ['article_id', 'published'], (person, d) => person.rpc('cmd_article_publish', { p_id: d.article_id, p_published: d.published })));
