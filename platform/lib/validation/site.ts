import { z } from 'zod';
import { email, orgName, personName } from './auth';

/** Input rules for the public site's forms. The database commands check the same things again. */

export const platforms = ['tiktok', 'instagram', 'youtube', 'snapchat', 'x'] as const;
export const budgetRanges = ['under_5k', '5k_20k', '20k_50k', 'over_50k', 'unsure'] as const;

const optional = <S extends z.ZodType>(schema: S) => z.union([z.literal(''), schema]).optional();
const phone = z.string().trim().regex(/^\+?[0-9 ]{6,20}$/);
export const httpUrl = z
  .string()
  .trim()
  .max(500)
  .regex(/^https?:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:[0-9]{2,5})?(\/\S*)?$/i);
const agreed = z.literal('on');

export const campaignRequestInput = z.object({
  full_name: personName,
  email,
  phone: optional(phone),
  org_name: orgName,
  goal: z.string().trim().min(1).max(1000),
  platforms: z.array(z.enum(platforms)).max(platforms.length),
  budget_range: optional(z.enum(budgetRanges)),
  content_url: optional(httpUrl),
  consent: agreed,
});

export const contactInput = z.object({
  full_name: personName,
  email,
  phone: optional(phone),
  subject: optional(z.string().trim().max(160)),
  message: z.string().trim().min(1).max(2000),
  consent: agreed,
});

export const inquiryUpdateInput = z.object({
  id: z.uuid(),
  status: z.enum(['new', 'in_progress', 'closed']),
  note: z.string().trim().max(2000).optional(),
});

const account = z.object({
  platform: z.enum(platforms),
  handle: z
    .string()
    .trim()
    .transform((value) => value.replace(/^@/, ''))
    .pipe(z.string().regex(/^[A-Za-z0-9._-]{2,60}$/)),
});

export const clipperApplicationInput = z.object({
  display_name: z.string().trim().min(1).max(80),
  country: z.string().trim().max(60),
  city: z.string().trim().max(60),
  bio: z.string().trim().max(600),
  accounts: z.array(account).min(1).max(3),
  sample_links: z.array(httpUrl).min(1).max(3),
  age: agreed,
  terms: agreed,
});
