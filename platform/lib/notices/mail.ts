import 'server-only';
import { createTransport } from 'nodemailer';
import { serverEnv, type ServerEnv } from '@/lib/env.server';
import { messages } from '@/lib/i18n/messages';
import { letterOf } from './letter';

/**
 * Sending an email, behind one small interface so that changing who sends changes this file and
 * nothing that uses it. Three answers: nobody; the mail catcher of the local stack, which delivers
 * to no one; and any mail server that speaks SMTP, which is how every provider can be reached.
 */
export interface Mail {
  to: string;
  subject: string;
  text: string;
  locale: 'ar' | 'en';
}
export interface Mailer {
  /** Resolves once the provider has let us in, and throws when it does not. Asked before any message is taken up. */
  ready(): Promise<void>;
  /** Resolves once the provider has taken the message, and throws when it has not. */
  send(mail: Mail): Promise<void>;
  /** Hangs up. Called once, after the last message. */
  close(): void;
}

const LOCAL = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

/** Both names of the agency: one sender for the two languages. */
const SENDER = `${messages.ar.common.brand} · ${messages.en.common.brand}`;

/** The local catcher. Any other machine is refused, whatever the configuration says. */
function mailpit(address: string): Mailer {
  const url = new URL('/api/v1/send', address);
  if (!LOCAL.has(url.hostname)) throw new Error('the mail catcher must be on this machine');
  return {
    ready: async () => undefined,
    async send({ to, subject, text, locale }) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ From: { Name: SENDER, Email: 'notifications@clipmode.invalid' }, To: [{ Email: to }], Subject: subject, Text: text, HTML: letterOf(text, locale) }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      await response.body?.cancel();
      if (!response.ok) throw new Error(`the mail catcher answered ${response.status}`);
    },
    close: () => undefined,
  };
}

type SmtpEnv = Pick<ServerEnv, 'SMTP_HOST' | 'SMTP_PORT' | 'SMTP_USER' | 'SMTP_PASSWORD'>;

/**
 * How the mail server is spoken to. The password and the messages never travel in the open: port
 * 465 is encrypted from the first byte, and on any other port nothing is said before encryption
 * has started. Only a mail catcher on this machine may be spoken to without it.
 */
export function smtpOptions({ SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD }: SmtpEnv) {
  return {
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    requireTLS: !LOCAL.has(SMTP_HOST ?? ''),
    ...(SMTP_USER ? { auth: { user: SMTP_USER, pass: SMTP_PASSWORD } } : {}),
    // One conversation for all the messages that wait, and no waiting on a server that says nothing.
    pool: true as const,
    maxConnections: 1,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 15_000,
    dnsTimeout: 5_000,
    // A message is words. Nothing in one may make this server read a file or fetch an address.
    disableFileAccess: true,
    disableUrlAccess: true,
  };
}

/** Once a server has let this process in, it is not asked again before every few messages. */
let letIn = false;

function smtp(env: ServerEnv): Mailer {
  const missing = (['SMTP_HOST', 'MAIL_FROM'] as const).filter((name) => !env[name]);
  if (env.SMTP_USER && !env.SMTP_PASSWORD) throw new Error('emails cannot be sent: SMTP_PASSWORD is missing');
  if (missing.length > 0) throw new Error(`emails cannot be sent: ${missing.join(', ')} missing`);
  const transport = createTransport(smtpOptions(env));
  return {
    async ready() {
      if (!letIn) await transport.verify();
      letIn = true;
    },
    async send({ to, subject, text, locale }) {
      await transport.sendMail({
        // Objects, not strings: a string would be read for several addresses, and this names one person.
        from: { name: SENDER, address: env.MAIL_FROM! },
        to: { name: '', address: to },
        subject,
        text,
        html: letterOf(text, locale),
        // So that an "out of office" is not sent back to the agency for every notice.
        headers: { 'Auto-Submitted': 'auto-generated' },
      });
    },
    close: () => transport.close(),
  };
}

/** Whoever sends the platform's emails now, or null when nobody does. */
export function currentMailer(): Mailer | null {
  const env = serverEnv();
  if (env.MAIL_PROVIDER === 'smtp') return smtp(env);
  return env.MAIL_PROVIDER === 'mailpit' && env.MAILPIT_URL ? mailpit(env.MAILPIT_URL) : null;
}
