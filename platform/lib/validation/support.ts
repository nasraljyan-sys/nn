import { z } from 'zod';
import { channels, eventKinds } from '@/lib/notices/vocabulary';
import { audiences, categoryList } from '@/lib/support/vocabulary';
import { isUuid } from './campaigns';

/** Input rules for notifications, support and the learning centre, read from a form. */

const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const uuid = z.preprocess(posted, z.string().refine(isUuid));
const words = (min: number, max: number) => z.preprocess(posted, z.string().min(min).max(max));
const optional = (max: number) => z.preprocess((value) => posted(value) || null, z.string().max(max).nullable());
const oneOf = <const L extends readonly [string, ...string[]]>(list: L) => z.preprocess(posted, z.enum(list));
const ticked = z.preprocess((value) => value === 'on' || value === 'true', z.boolean());

export const noticeIdInput = z.object({ notice_id: uuid });
export const noticePanelInput = z.object({ panel: oneOf(['admin', 'brand', 'clipper']) });
export const templateKeyInput = z.object({ kind: oneOf(eventKinds), channel: oneOf(channels) });
export const templateInput = templateKeyInput.extend({
  subject_ar: words(3, 160),
  subject_en: z.preprocess(posted, z.string().max(160)),
  body_ar: z.preprocess(posted, z.string().max(1000)),
  body_en: z.preprocess(posted, z.string().max(1000)),
  active: ticked,
});

/** Without a client, the message is a clipper's own. */
export const ticketInput = z.object({
  org_id: z.preprocess((value) => posted(value) || null, z.string().refine(isUuid).nullable()),
  category: oneOf(categoryList),
  subject: words(3, 160),
  words: words(2, 4000),
});
export const replyInput = z.object({ ticket_id: uuid, words: words(2, 4000), internal: ticked });
export const assignInput = z.object({ ticket_id: uuid, member: uuid });
export const ticketStatusInput = z.object({ ticket_id: uuid, status: oneOf(['resolved', 'closed']) });

export const articleInput = z.object({
  article_id: z.preprocess((value) => posted(value) || null, z.string().refine(isUuid).nullable()),
  audience: oneOf(audiences),
  heading_ar: words(3, 160),
  heading_en: optional(160),
  text_ar: words(10, 20_000),
  text_en: optional(20_000),
  sort: z.preprocess((value) => (/^\d{1,4}$/.test(posted(value)) ? Number(posted(value)) : null), z.number().int().min(0).max(9999)),
});
export const publishInput = z.object({ article_id: uuid, published: ticked });
