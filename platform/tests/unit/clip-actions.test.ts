// The one clip action with steps of its own: submitting a link counts the attempt first and
// then sends the person somewhere. What the commands themselves do is proven in the database
// tests; here the database only answers or refuses.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FormState } from '@/lib/errors';

const CLIP = '5b0c7a52-0d7e-4c59-9a35-8f3a3f1f7c11';
const fake = vi.hoisted(() => ({
  steps: [] as string[],
  answer: { data: null, error: null } as { data: unknown; error: { message: string; details?: string } | null },
  signedIn: true,
  attempt: { allowed: true } as { allowed: boolean; retryAfterSeconds?: number },
}));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc: async (name: string) => (fake.steps.push(name), fake.answer) }) }));
vi.mock('@/lib/supabase/system', () => ({ countAttempt: async (bucket: string, subject: string) => (fake.steps.push(`${bucket} ${subject}`), fake.attempt) }));
vi.mock('@/lib/auth/context', () => ({ getSessionContext: async () => (fake.signedIn ? { user_id: 'the-person' } : null) }));
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'ar' }));
class Redirected extends Error {
  constructor(readonly to: unknown) {
    super('redirected');
  }
}
vi.mock('@/lib/i18n/navigation', () => ({
  redirect: (to: unknown) => {
    throw new Redirected(to);
  },
}));

const { submitClipAction } = await import('@/lib/clips/actions');

const typedIn = {
  campaign_id: '3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b',
  social_account_id: '9f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b',
  url: 'https://www.tiktok.com/@somebody/video/7301234567890123456',
};
const submit = (fields: Record<string, string>): Promise<FormState> => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return submitClipAction(null, form);
};
const landing = (fields: Record<string, string>) =>
  submit(fields).then(
    () => null,
    (thrown: unknown) => {
      if (thrown instanceof Redirected) return thrown.to;
      throw thrown;
    },
  );

beforeEach(() => {
  fake.steps.length = 0;
  fake.answer = { data: { clip_id: CLIP, platform: 'tiktok', url: typedIn.url }, error: null };
  fake.signedIn = true;
  fake.attempt = { allowed: true };
});

describe('where a submitted clip leads', () => {
  it('goes to the page of the clip the database made, in the language of the form', async () => {
    expect(await landing({ ...typedIn, locale: 'en' })).toEqual({ href: `/clipper/clips/${CLIP}?done=submitted`, locale: 'en' });
  });

  it('takes nothing else from the form: not the link, another address, or an unknown language', async () => {
    const posted = { ...typedIn, url: '//elsewhere.test/@a/video/1?done=x', locale: '//elsewhere.test', next: '//elsewhere.test', clip_id: 'other' };
    expect(await landing(posted)).toEqual({ href: `/clipper/clips/${CLIP}?done=submitted`, locale: 'ar' });
  });
});

describe('counting attempts to submit', () => {
  it('counts a well-formed attempt against the person before the database sees it', async () => {
    await landing(typedIn);
    expect(fake.steps).toEqual(['clip_submit_attempt the-person', 'cmd_clip_submit']);
  });

  it('stops at the limit, says how long to wait and gives back what was typed', async () => {
    fake.attempt = { allowed: false, retryAfterSeconds: 90 };
    expect(await submit(typedIn)).toEqual({ ok: false, code: 'RATE_LIMITED', retryAfterSeconds: 90, values: typedIn });
    expect(fake.steps).not.toContain('cmd_clip_submit');
  });

  it('does not reach the count without a form that can be read, or without a person', async () => {
    expect(await submit({ ...typedIn, url: ' ' })).toMatchObject({ code: 'VALIDATION_FAILED', fields: { url: expect.any(String) } });
    fake.signedIn = false;
    expect(await submit(typedIn)).toMatchObject({ code: 'UNAUTHENTICATED', values: typedIn });
    expect(fake.steps).toEqual([]);
  });
});

describe('a refused link', () => {
  it.each([
    [{ message: 'SUBMISSIONS_CLOSED', details: 'paused' }, { code: 'SUBMISSIONS_CLOSED', detail: 'paused' }],
    [{ message: 'CLIP_DUPLICATE', details: 'own' }, { code: 'CLIP_DUPLICATE', detail: 'own' }],
    [{ message: 'CLIP_DUPLICATE', details: 'clips_platform_platform_video_id_key' }, { code: 'CLIP_DUPLICATE' }],
    [{ message: 'RATE_LIMITED', details: '1800' }, { code: 'RATE_LIMITED', retryAfterSeconds: 1800 }],
    [{ message: 'relation "clips" is locked', details: 'internal' }, { code: 'INTERNAL' }],
  ])('keeps what is known of %o, and what was typed', async (error, known) => {
    fake.answer = { data: null, error };
    expect(await submit(typedIn)).toEqual({ ok: false, ...known, values: typedIn });
  });
});
