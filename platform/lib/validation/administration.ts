import { z } from 'zod';
import { settingKeys, settingKinds, type SettingKey } from '@/lib/administration/vocabulary';
import { reasonKinds } from '@/lib/clips/vocabulary';
import { normaliseDigits, parseAmountToHalalas } from '@/lib/money';
import { isUuid } from './campaigns';

/** Input rules for the agency's administration, read from a form as lib/validation/rewards.ts reads it. */

const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const uuid = z.preprocess(posted, z.string().refine(isUuid));
const reason = z.preprocess(posted, z.string().min(3).max(1000));

type Json = string | number | boolean | null | { [name: string]: Json };

const whole = (text: string): number | null => {
  const digits = normaliseDigits(text);
  return /^\d{1,9}$/.test(digits) ? Number(digits) : null;
};

/** The value of a setting as the database keeps it, or undefined when it cannot be one. Its limits are the database's to judge. */
export function settingValue(key: SettingKey, part: string, fields: { value: string; max: string; window: string }): Json | undefined {
  const { value } = fields;
  switch (settingKinds[key]) {
    case 'bool':
      return value === 'true' ? true : value === 'false' ? false : undefined;
    case 'choice':
      return value === '' ? null : value;
    case 'int':
      return whole(value) ?? undefined;
    // Typed in riyals, kept in halalas like every amount.
    case 'amount':
      return parseAmountToHalalas(value) ?? undefined;
    case 'decimal': {
      const digits = normaliseDigits(value);
      return /^\d{1,3}(\.\d{1,2})?$/.test(digits) ? Number(digits) : undefined;
    }
    case 'map': {
      const figure = value === '' ? null : whole(value);
      return part === '' || (value !== '' && figure === null) ? undefined : { [part]: figure };
    }
    case 'limits': {
      const max = whole(fields.max);
      const minutes = whole(fields.window);
      return part === '' || max === null || minutes === null ? undefined : { [part]: { max, window_minutes: minutes } };
    }
  }
}

export const settingFields = ['key', 'part', 'value', 'max', 'window'] as const;
export const settingInput = z
  .object({
    key: z.preprocess(posted, z.enum(settingKeys)),
    part: z.preprocess(posted, z.string().max(40)),
    value: z.preprocess(posted, z.string().max(40)),
    max: z.preprocess(posted, z.string().max(40)),
    window: z.preprocess(posted, z.string().max(40)),
  })
  .transform((d, ctx) => {
    const value = settingValue(d.key, d.part, d);
    if (value === undefined) {
      ctx.addIssue({ code: 'custom', path: ['value'] });
      return z.NEVER;
    }
    return { key: d.key, value };
  });

export const reasonFields = ['code', 'kind', 'label_ar', 'label_en', 'active', 'sort'] as const;
export const reasonSaveInput = z.object({
  code: z.preprocess((value) => posted(value).toUpperCase(), z.string().regex(/^[A-Z][0-9]{1,2}$/)),
  kind: z.preprocess(posted, z.enum(reasonKinds)),
  label_ar: z.preprocess(posted, z.string().min(3).max(120)),
  label_en: z.preprocess(posted, z.string().min(3).max(120)),
  active: z.preprocess((value) => posted(value) === 'on', z.boolean()),
  sort: z.preprocess((value) => whole(posted(value)), z.number().max(9999)),
});

export const clipperReasonInput = z.object({ clipper_id: uuid, reason });
export const managerInput = z.object({ campaign_id: uuid, manager: uuid });
