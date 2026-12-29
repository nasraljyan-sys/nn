import 'server-only';
import { serverEnv } from '@/lib/env.server';
import { claimEmails, emailDone } from '@/lib/supabase/system';
import { currentMailer } from './mail';
import { linkOf } from './vocabulary';

/**
 * Sends the emails that wait, a few at a time, and says how many went. Without a mailer it
 * claims nothing. The database counts the attempts: one that fails is tried again, three times
 * at most. A message that was sent but could not be written down as sent may arrive twice.
 */
export async function deliverEmails(limit = 20): Promise<number> {
  const mailer = currentMailer();
  if (!mailer) return 0;
  const { APP_ORIGIN } = serverEnv();
  let sent = 0;
  try {
    // Before the claim, which counts as an attempt: a wrong password must not use up all three of them.
    await mailer.ready();
    for (const mail of await claimEmails(limit)) {
      const locale = mail.locale === 'en' ? 'en' : 'ar';
      const link = linkOf(mail.link);
      const address = link === null ? '' : `\n\n${new URL(`${locale === 'en' ? '/en' : ''}${link}`, APP_ORIGIN)}`;
      try {
        await mailer.send({ to: mail.email, subject: mail.subject, text: `${mail.body}${address}`, locale });
        sent += 1;
        await emailDone(mail.notification_id, null);
      } catch (error) {
        await emailDone(mail.notification_id, error instanceof Error ? error.message : 'unknown');
      }
    }
  } finally {
    mailer.close();
  }
  return sent;
}
