import 'server-only';
import { revalidatePath } from 'next/cache';
import { getLocale } from 'next-intl/server';
import type { z } from 'zod';
import { fail, fieldsOf, parse, typed } from '@/lib/action-helpers';
import { failureOf, type ActionFailure } from '@/lib/errors';
import { locales, type Locale } from '@/lib/i18n/routing';
import { createClient } from '@/lib/supabase/server';

/**
 * What the campaign actions have in common: a form is checked, one database command runs
 * under the person's own session, and its outcome becomes a stable code. Not a
 * `'use server'` file: nothing here can be called from a browser.
 */

type Person = Awaited<ReturnType<typeof createClient>>;
interface Answer<T> {
  data: T;
  error: { message: string; details?: string | null } | null;
}
export type Outcome<T> = { answer: T } | { failure: ActionFailure };

/**
 * Checks the named fields with the schema, runs the command, and on success has every page
 * read again. A refusal keeps what was typed.
 */
export async function runCommand<S extends z.ZodType, T>(
  form: FormData,
  schema: S,
  names: readonly string[],
  command: (person: Person, input: z.infer<S>) => PromiseLike<Answer<T>>,
): Promise<{ input: z.infer<S>; answer: NonNullable<T> } | { failure: ActionFailure }> {
  const parsed = parse(schema, form, fieldsOf(form, names));
  if ('failure' in parsed) return parsed;
  const outcome = settled(form, await command(await createClient(), parsed.data));
  return 'failure' in outcome ? outcome : { input: parsed.data, answer: outcome.answer };
}

/** The second half of `runCommand`, for an action that reads something before its command. */
export function settled<T>(form: FormData, { data, error }: Answer<T>): Outcome<NonNullable<T>> {
  if (error) return { failure: fail(failureOf(error), { values: typed(form) }) };
  revalidatePath('/[locale]/(panel)', 'layout');
  // A command that returns nothing answers null; its action does not look at the answer.
  return { answer: data as NonNullable<T> };
}

/** For an action whose success says nothing more than that it worked. */
export function plain(outcome: Outcome<unknown>): { ok: true } | ActionFailure {
  return 'failure' in outcome ? outcome.failure : { ok: true };
}

/** One whole number out of a command's JSON answer. Our own commands always send it. */
export function figureOf(answer: unknown, name: string): number {
  const value = typeof answer === 'object' && answer !== null ? (answer as Record<string, unknown>)[name] : undefined;
  if (typeof value !== 'number') throw new Error(`the command did not answer ${name}`);
  return value;
}

/** The language of the page an action goes to: the form's hidden `locale` when it is one of ours. */
export async function localeOf(form: FormData): Promise<Locale> {
  const posted = form.get('locale');
  return locales.find((locale) => locale === posted) ?? ((await getLocale()) as Locale);
}
