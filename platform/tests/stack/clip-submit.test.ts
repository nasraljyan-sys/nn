// What the submit action does outside the database (TEST-PLAN §7): the address somebody
// submits is never opened, and attempts are counted even when every one of them is refused.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { submitClipAction } from '@/lib/clips/actions';
import { campaignAt, clipperPerson, type WorldPerson } from '../support/campaign-world';
import { sampleLink, verifiedAccount } from '../support/clip-world';
import { emptyStack, stackPool } from '../support/stack';

const session = vi.hoisted(() => ({ client: null as unknown, userId: '' }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => session.client }));
vi.mock('@/lib/auth/context', () => ({ getSessionContext: async () => ({ user_id: session.userId }) }));
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'ar' }));
vi.mock('@/lib/i18n/navigation', () => ({ redirect: ({ href }: { href: string }) => ({ ok: true, href }) }));

let clipper: WorldPerson;
let campaignId = '';
let accountId = '';
let handle = '';

const submit = (url: string) => {
  const form = new FormData();
  for (const [name, value] of Object.entries({ locale: 'ar', campaign_id: campaignId, social_account_id: accountId, url })) form.set(name, value);
  return submitClipAction(null, form);
};

beforeAll(async () => {
  clipper = await clipperPerson();
  ({ campaignId } = await campaignAt('joined', { clipper }));
  ({ accountId, handle } = await verifiedAccount(clipper));
  session.client = clipper.session.client;
  session.userId = clipper.id;
});

afterAll(emptyStack);

describe('submitting a clip', () => {
  it('never opens the address, wherever it leads', async () => {
    let requests = 0;
    const listener = createServer((_request, response) => {
      requests += 1;
      response.end();
    });
    await new Promise<void>((resolve) => listener.listen(0, '127.0.0.1', resolve));
    const { port } = listener.address() as AddressInfo;
    try {
      for (const url of [`http://127.0.0.1:${port}/video/1`, `https://www.tiktok.com@127.0.0.1:${port}/@${handle}/video/7412345678901234567`]) {
        expect(await submit(url)).toMatchObject({ ok: false });
      }
      expect(requests).toBe(0);
    } finally {
      await new Promise((resolve) => listener.close(resolve));
    }
  });

  it('counts refused attempts too, and stops at the limit', async () => {
    const { rows } = await stackPool().query(`select value->'clip_submit_attempt' as bucket from public.settings where key = 'rate_limits'`);
    const { max } = rows[0].bucket as { max: number };
    // The two of the test above are already counted.
    for (let attempt = 2; attempt < max; attempt += 1) expect(await submit('https://example.com/nothing')).not.toMatchObject({ code: 'RATE_LIMITED' });
    expect(await submit(sampleLink('tiktok', handle))).toMatchObject({ ok: false, code: 'RATE_LIMITED' });
    const { rows: clips } = await stackPool().query('select count(*)::int as count from public.clips where clipper_id = $1', [clipper.id]);
    expect(clips[0].count).toBe(0);
  }, 60_000);
});
