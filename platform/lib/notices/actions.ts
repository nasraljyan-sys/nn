'use server';

import { revalidatePath } from 'next/cache';
import { localeOf, plain, runCommand } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import { redirect } from '@/lib/i18n/navigation';
import { createClient } from '@/lib/supabase/server';
import { noticeIdInput, noticePanelInput, templateInput, templateKeyInput } from '@/lib/validation/support';
import { linkOf } from './vocabulary';

/** Reading notifications, and the owner's own texts for them. The database decides whose is whose. */

type Act = (previous: FormState, form: FormData) => Promise<FormState>;

/** Marks one read and goes where it leads. One that leads nowhere, or is not theirs, stays on the page. */
export async function openNoticeAction(form: FormData): Promise<void> {
  const { panel } = noticePanelInput.parse({ panel: form.get('panel') });
  const input = noticeIdInput.safeParse({ notice_id: form.get('notice_id') });
  const { data, error } = input.success ? await (await createClient()).rpc('cmd_notifications_read', { p_id: input.data.notice_id }) : { data: null, error: null };
  if (error) console.error('notification not opened', error.message);
  revalidatePath('/[locale]/(panel)', 'layout');
  redirect({ href: linkOf(data) ?? `/${panel}/notifications`, locale: await localeOf(form) });
}

export const readAllNoticesAction: Act = async (_previous, form) =>
  plain(await runCommand(form, noticePanelInput, ['panel'], (person, d) => person.rpc('cmd_notifications_read', { p_panel: d.panel })));

export const saveTemplateAction: Act = async (_previous, form) =>
  plain(
    await runCommand(form, templateInput, ['kind', 'channel', 'subject_ar', 'subject_en', 'body_ar', 'body_en', 'active'], (person, d) =>
      person.rpc('cmd_template_save', {
        p_kind: d.kind,
        p_channel: d.channel,
        p_subject_ar: d.subject_ar,
        p_subject_en: d.subject_en,
        p_body_ar: d.body_ar,
        p_body_en: d.body_en,
        p_active: d.active,
      }),
    ),
  );

export const resetTemplateAction: Act = async (_previous, form) =>
  plain(await runCommand(form, templateKeyInput, ['kind', 'channel'], (person, d) => person.rpc('cmd_template_reset', { p_kind: d.kind, p_channel: d.channel })));
