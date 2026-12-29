import { createServer, type AddressInfo, type Server, type Socket } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Setting } from '@/lib/administration/narrow';
import { letterOf } from '@/lib/notices/letter';

const env = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@/lib/env.server', () => ({ serverEnv: () => env.value }));
/** The module remembers that a server let it in, so each test starts with a fresh one. */
const load = () => import('@/lib/notices/mail');

/** A mail server of forty lines: it writes down what it is told, and refuses a password if asked to. */
let server: Server;
let refuses = false;
let said: string[] = [];
let letters: string[] = [];
let calls = 0;
function talk(socket: Socket) {
  calls += 1;
  let inside = false;
  let letter = '';
  let waiting = '';
  const answer = (line: string) => socket.write(`${line}\r\n`);
  answer('220 test');
  socket.on('error', () => undefined);
  socket.on('data', (chunk) => {
    waiting += chunk.toString('utf8');
    for (let end = waiting.indexOf('\r\n'); end !== -1; end = waiting.indexOf('\r\n')) {
      const line = waiting.slice(0, end);
      waiting = waiting.slice(end + 2);
      if (inside) {
        if (line !== '.') letter += `${line}\n`;
        else {
          inside = false;
          letters.push(letter);
          letter = '';
          answer('250 taken');
        }
        continue;
      }
      said.push(line);
      if (line.startsWith('EHLO')) answer('250-test\r\n250 AUTH PLAIN');
      else if (line.startsWith('AUTH')) answer(refuses ? '535 no' : '235 yes');
      else if (line === 'STARTTLS') answer('502 not here');
      else if (line === 'DATA') {
        inside = true;
        answer('354 go on');
      } else if (line === 'QUIT') socket.end('221 bye\r\n');
      else answer('250 ok');
    }
  });
}

beforeEach(async () => {
  vi.resetModules();
  refuses = false;
  said = [];
  letters = [];
  calls = 0;
  server = createServer(talk);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  env.value = { MAIL_PROVIDER: 'smtp', SMTP_HOST: '127.0.0.1', SMTP_PORT: (server.address() as AddressInfo).port, SMTP_USER: 'agency', SMTP_PASSWORD: 'a password', MAIL_FROM: 'notices@agency.test' };
});
afterEach(() => new Promise<void>((resolve) => void server.close(() => resolve())));

const mail = { to: 'someone@example.test', subject: 'حملتك جاهزة', text: 'مرحباً.\n\nhttps://app.example.test/brand', locale: 'ar' as const };
/** The parts of a message as they read: every part here is base64 or quoted-printable. */
const decoded = (letter: string) =>
  letter.split(/\n--[^\n]+\n/).slice(1).map((part) => {
    const [head, ...body] = part.split('\n\n');
    const text = body.join('\n\n');
    return /base64/i.test(head!) ? Buffer.from(text, 'base64').toString('utf8') : Buffer.from(text.replace(/=\n/g, '').replace(/=([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))), 'latin1').toString('utf8');
  });

describe('the mail server', () => {
  it('gets one message for one person, from both names of the agency, as words and as a page', async () => {
    const mailer = (await load()).currentMailer()!;
    await mailer.ready();
    await mailer.send(mail);
    mailer.close();
    expect(said.filter((line) => /^(MAIL|RCPT)/.test(line))).toEqual(['MAIL FROM:<notices@agency.test>', 'RCPT TO:<someone@example.test>']);
    expect(Buffer.from(said.find((line) => line.startsWith('AUTH PLAIN'))!.slice(11), 'base64').toString()).toBe('\0agency\0a password');
    expect(letters).toHaveLength(1);
    expect(letters[0]).toMatch(/^To: <?someone@example\.test>?$/m);
    expect(letters[0]).toMatch(/^Auto-Submitted: auto-generated$/m);
    const [words, page] = decoded(letters[0]!);
    expect(words!.trim()).toBe(mail.text);
    expect(page).toContain('<html lang="ar" dir="rtl">');
  });

  it('never reads several people out of one address', async () => {
    const mailer = (await load()).currentMailer()!;
    await mailer.send({ ...mail, to: 'one@example.test, other@example.test' }).catch(() => undefined);
    await mailer.send({ ...mail, to: 'one@example.test\r\nRCPT TO:<other@example.test>' }).catch(() => undefined);
    mailer.close();
    for (const line of said) expect(line).not.toMatch(/^RCPT TO:<other@/);
  });

  it('says so when it does not let us in, and is asked only once when it does', async () => {
    refuses = true;
    const { currentMailer } = await load();
    const refused = currentMailer()!;
    await expect(refused.ready()).rejects.toThrow('535');
    refused.close();
    refuses = false;
    for (const mailer of [currentMailer()!, currentMailer()!]) {
      await mailer.ready();
      mailer.close();
    }
    expect(calls).toBe(2);
  });

  it('is spoken to in the open only on this machine', async () => {
    const { smtpOptions } = await load();
    const at = (SMTP_HOST: string, SMTP_PORT: number) => smtpOptions({ SMTP_HOST, SMTP_PORT, SMTP_USER: 'agency', SMTP_PASSWORD: 'x' });
    expect(at('smtp.example.test', 465)).toMatchObject({ secure: true, requireTLS: true });
    expect(at('smtp.example.test', 587)).toMatchObject({ secure: false, requireTLS: true });
    expect(at('127.0.0.1', 1025)).toMatchObject({ secure: false, requireTLS: false });
    // This one offers no encryption, and is treated as any other machine: nothing is said to it after the greeting.
    const { createTransport } = await import('nodemailer');
    const transport = createTransport({ ...at('smtp.example.test', 587), host: '127.0.0.1', port: env.value.SMTP_PORT as number });
    await expect(transport.sendMail({ from: 'notices@agency.test', to: mail.to, text: 'x' })).rejects.toThrow();
    transport.close();
    expect(said.filter((line) => !/^(EHLO|STARTTLS|QUIT)/.test(line))).toEqual([]);
  });

  it('names what is missing, and is nobody until it is chosen', async () => {
    const { currentMailer } = await load();
    env.value = { MAIL_PROVIDER: 'smtp', SMTP_PORT: 465 };
    expect(() => currentMailer()).toThrow('SMTP_HOST, MAIL_FROM missing');
    env.value = { MAIL_PROVIDER: 'smtp', SMTP_PORT: 465, SMTP_HOST: 'x', MAIL_FROM: 'a@b.test', SMTP_USER: 'agency' };
    expect(() => currentMailer()).toThrow('SMTP_PASSWORD is missing');
    env.value = { MAIL_PROVIDER: 'none' };
    expect(currentMailer()).toBeNull();
  });
});

describe('what the owner is told about mail', () => {
  it('is that it works only when the database puts letters in line and this server has somebody to send them', async () => {
    const { emailsLeave } = await import('@/lib/administration/data');
    const chosen = (value: string) => new Map([['email_provider', { key: 'email_provider', value } as unknown as Setting]]);
    expect(emailsLeave(chosen('smtp'))).toBe(true);
    expect(emailsLeave(chosen('none'))).toBe(false);
    expect(emailsLeave(new Map())).toBe(false);
    env.value = { MAIL_PROVIDER: 'none' };
    expect(emailsLeave(chosen('smtp'))).toBe(false);
  });
});

describe('a letter as a page', () => {
  it('starts from the side of its language and carries nothing that runs', () => {
    const page = letterOf('Tom & "Jerry" <script>alert(1)</script>\nsecond line\n\nhttps://app.example.test/en/x?a=1&b=2', 'en');
    expect(page).toContain('<html lang="en" dir="ltr">');
    expect(page).toContain('<p>Tom &amp; &quot;Jerry&quot; &lt;script&gt;alert(1)&lt;/script&gt;<br>second line</p>');
    expect(page).toContain('<a href="https://app.example.test/en/x?a=1&amp;b=2" dir="ltr">https://app.example.test/en/x?a=1&amp;b=2</a>');
    expect(letterOf('javascript:alert(1)', 'ar')).not.toContain('<a ');
  });
});
