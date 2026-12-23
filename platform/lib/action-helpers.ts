import type { z } from 'zod';
import type { ActionFailure, ErrorCode } from '@/lib/errors';
import { fieldErrors } from '@/lib/validation/auth';

/**
 * What every server action does with a form before and after it calls the database:
 * read the fields, check them, and answer a refusal in the one shape the forms understand.
 * Not a `'use server'` file: these are helpers of the actions, not actions themselves.
 */

/** A refusal. Takes a code, or what `failureOf` made of a database error (a code and, for three codes, its list). */
export function fail(reason: ErrorCode | { code: ErrorCode; detail?: string }, extra: Partial<ActionFailure> = {}): ActionFailure {
  return typeof reason === 'string' ? { ok: false, code: reason, ...extra } : { ok: false, ...reason, ...extra };
}

/** What was typed, so an error does not empty the form. Lists are joined with commas. Files and framework fields are left out. */
export function typed(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value !== 'string' || key.startsWith('$')) continue;
    out[key] = key in out ? `${out[key]},${value}` : value;
  }
  return out;
}

/**
 * The posted values of the named fields, as a schema of lib/validation takes them: the one
 * value of a field, null when the form does not carry it, and every value when a name was
 * posted more than once (several ticked boxes of one group).
 */
export function fieldsOf<const N extends string>(form: FormData, names: readonly N[]): Record<N, FormDataEntryValue | FormDataEntryValue[] | null> {
  const out = {} as Record<N, FormDataEntryValue | FormDataEntryValue[] | null>;
  for (const name of names) {
    const values = form.getAll(name);
    out[name] = values.length > 1 ? values : (values[0] ?? null);
  }
  return out;
}

/** Checks the input. A refusal names each wrong field and carries back what was typed. */
export function parse<S extends z.ZodType>(schema: S, form: FormData, input: unknown): { data: z.infer<S> } | { failure: ActionFailure } {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  return { failure: fail('VALIDATION_FAILED', { fields: fieldErrors(result.error), values: typed(form) }) };
}
