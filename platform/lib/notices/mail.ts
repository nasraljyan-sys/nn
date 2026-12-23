import 'server-only';
import { serverEnv } from '@/lib/env.server';

/**
 * Sending an email, behind one small interface so that choosing a provider changes this file
 * and nothing that uses it. No provider has been chosen: the two answers today are nobody,
 * and the mail catcher of the local stack, which delivers to no one.
 */
export interface Mail {
  to: string;
  subject: string;
  text: string;
}
export interface Mailer {
  /** Resolves once the provider has taken the message, and throws when it has not. */
  send(mail: Mail): Promise<void>;
}

const LOCAL = new Set(['127.0.0.1', 'localhost', '[::1]']);

/** The local catcher. Any other machine is refused, whatever the configuration says. */
function mailpit(address: string): Mailer {
  const url = new URL('/api/v1/send', address);
  if (!LOCAL.has(url.hostname)) throw new Error('the mail catcher must be on this machine');
  return {
    async send({ to, subject, text }) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ From: { Name: 'Clip Mode', Email: 'notifications@clipmode.invalid' }, To: [{ Email: to }], Subject: subject, Text: text }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      await response.body?.cancel();
      if (!response.ok) throw new Error(`the mail catcher answered ${response.status}`);
    },
  };
}

/** Whoever sends the platform's emails now, or null when nobody does. */
export function currentMailer(): Mailer | null {
  const { MAIL_PROVIDER, MAILPIT_URL } = serverEnv();
  return MAIL_PROVIDER === 'mailpit' && MAILPIT_URL ? mailpit(MAILPIT_URL) : null;
}
