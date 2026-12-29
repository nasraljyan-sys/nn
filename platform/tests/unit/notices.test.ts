import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '@/lib/i18n/messages';
import { eventKeyOf, eventKinds, eventPanels, linkOf } from '@/lib/notices/vocabulary';
import { brandCategories, clipperCategories, ticketCategories } from '@/lib/support/vocabulary';
import { articleInput, noticeIdInput, replyInput, templateInput, ticketInput } from '@/lib/validation/support';

const system = vi.hoisted(() => ({ claimEmails: vi.fn(), emailDone: vi.fn() }));
vi.mock('@/lib/supabase/system', () => system);
const env = vi.hoisted(() => ({ APP_ORIGIN: 'https://app.example.test', MAIL_PROVIDER: 'none', MAILPIT_URL: 'http://127.0.0.1:54324' as string | undefined }));
vi.mock('@/lib/env.server', () => ({ serverEnv: () => env }));
const { deliverEmails } = await import('@/lib/notices/deliver');

const sql = readFileSync('supabase/migrations/20261222002800_notices_support.sql', 'utf8');
// The latest migration that writes the list of events.
const events = readdirSync('supabase/migrations')
  .sort()
  .map((name) => readFileSync(`supabase/migrations/${name}`, 'utf8'))
  .findLast((text) => text.includes('function internal.notification_events()')) as string;
const id = 'b3b2c1a0-1111-4222-8333-444455556666';

describe('the events a person is told of', () => {
  it('are those of the database, each with its name in both languages', () => {
    const list = events.slice(events.indexOf('function internal.notification_events()'));
    const inDatabase = [...list.slice(0, list.indexOf('$$;')).matchAll(/\('([a-z_]+\.[a-z_0-9]+)', '([a-z]+)'/g)];
    expect(inDatabase.map(([, kind]) => kind).sort()).toEqual([...eventKinds].sort());
    expect([...new Set(inDatabase.map(([, , panel]) => panel))].sort()).toEqual([...eventPanels].sort());
    for (const language of [messages.ar, messages.en]) expect(Object.keys(language.noticeTexts.events).sort()).toEqual(eventKinds.map(eventKeyOf).sort());
  });

  it('lead only inside the platform', () => {
    for (const link of ['/clipper/clips/x-1', '/admin/campaigns/1?tab=funding', '/brand']) expect(linkOf(link)).toBe(link);
    for (const link of ['https://evil.test', '//evil.test', '/\\evil.test', '/admin/../x', '/adminx', '/account', 'javascript:alert(1)', '/brand/\n', '', null, undefined]) expect(linkOf(link), String(link)).toBeNull();
  });
});

describe('what support and the learning centre accept', () => {
  it('names what a message may be about as the database does', () => {
    const [, mine, theirs] = /then '\{([a-z,]+)\}'::text\[\] else '\{([a-z,]+)\}'::text\[\] end\)/.exec(sql.slice(sql.indexOf('function public.cmd_ticket_open')))!;
    expect(mine!.split(',')).toEqual([...clipperCategories]);
    expect(theirs!.split(',')).toEqual([...brandCategories]);
    for (const language of [messages.ar, messages.en]) expect(Object.keys(language.support.categories).sort()).toEqual([...ticketCategories].sort());
  });

  it('takes a clipper’s message without a client, and refuses an address that is not one', () => {
    const good = { org_id: '', category: 'clip', subject: ' سؤال عن مقطع ', words: 'لماذا رُفض؟' };
    expect(ticketInput.parse(good)).toEqual({ org_id: null, category: 'clip', subject: 'سؤال عن مقطع', words: 'لماذا رُفض؟' });
    for (const wrong of [{ org_id: 'x' }, { category: 'nothing' }, { subject: 'ab' }, { words: ' ' }, { words: 'x'.repeat(4001) }]) expect(ticketInput.safeParse({ ...good, ...wrong }).success, JSON.stringify(wrong).slice(0, 40)).toBe(false);
    expect(noticeIdInput.safeParse({ notice_id: '1' }).success).toBe(false);
  });

  it('counts a reply as a note only when it was ticked', () => {
    const reply = (internal: unknown) => replyInput.parse({ ticket_id: id, words: 'نعم', internal }).internal;
    expect([reply(null), reply('on'), reply('true'), reply('false')]).toEqual([false, true, true, false]);
  });

  it('keeps an article’s order a whole number and its English optional', () => {
    const good = { article_id: '', audience: 'brand', heading_ar: 'عنوان', heading_en: ' ', text_ar: 'نص طويل بما يكفي', text_en: '', sort: '10' };
    expect(articleInput.parse(good)).toMatchObject({ article_id: null, heading_en: null, text_en: null, sort: 10 });
    for (const sort of ['', '-1', '1.5', '10000', 'x']) expect(articleInput.safeParse({ ...good, sort }).success, sort).toBe(false);
    expect(templateInput.safeParse({ kind: 'nothing.known', channel: 'email', subject_ar: 'عنوان' }).success).toBe(false);
  });
});

describe('sending the emails that wait', () => {
  const mail = { notification_id: id, email: 'someone@example.test', locale: 'en', subject: 'S', body: 'B', link: '/clipper/clips/1' };
  const posted = vi.fn();
  beforeEach(() => {
    env.MAIL_PROVIDER = 'mailpit';
    env.MAILPIT_URL = 'http://127.0.0.1:54324';
    system.claimEmails.mockReset().mockResolvedValue([mail]);
    system.emailDone.mockReset().mockResolvedValue(undefined);
    posted.mockReset().mockImplementation(async () => new Response('{}'));
    vi.stubGlobal('fetch', posted);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('claims nothing while nobody sends', async () => {
    env.MAIL_PROVIDER = 'none';
    expect(await deliverEmails()).toBe(0);
    expect(system.claimEmails).not.toHaveBeenCalled();
    expect(posted).not.toHaveBeenCalled();
  });

  it('sends the text with its address in the person’s language, and writes it down', async () => {
    expect(await deliverEmails()).toBe(1);
    const [url, request] = posted.mock.calls[0]!;
    expect(String(url)).toBe('http://127.0.0.1:54324/api/v1/send');
    expect(JSON.parse(request.body)).toMatchObject({ To: [{ Email: mail.email }], Subject: 'S', Text: 'B\n\nhttps://app.example.test/en/clipper/clips/1' });
    expect(system.emailDone).toHaveBeenCalledWith(id, null);
  });

  it('takes up no message while the mail server does not let us in', async () => {
    Object.assign(env, { MAIL_PROVIDER: 'smtp', SMTP_HOST: '127.0.0.1', SMTP_PORT: 1, MAIL_FROM: 'notices@agency.test' });
    await expect(deliverEmails()).rejects.toThrow();
    expect(system.claimEmails).not.toHaveBeenCalled();
  });

  it('writes down a failure and goes on, and never sends to another machine', async () => {
    system.claimEmails.mockResolvedValue([mail, { ...mail, notification_id: 'second', link: 'https://evil.test' }]);
    posted.mockResolvedValueOnce(new Response('', { status: 500 }));
    expect(await deliverEmails()).toBe(1);
    expect(system.emailDone).toHaveBeenNthCalledWith(1, id, 'the mail catcher answered 500');
    expect(JSON.parse(posted.mock.calls[1]![1].body).Text).toBe('B');
    env.MAILPIT_URL = 'https://mail.example.test';
    await expect(deliverEmails()).rejects.toThrow('this machine');
  });
});
