import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const openFile = vi.hoisted(() => vi.fn());
vi.mock('@/lib/campaigns/uploads', () => ({ openFile }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => 'the person' }));

const { GET } = await import('@/app/api/files/[id]/route');
const ID = '3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const get = (query = '') => GET(new NextRequest(`https://clip.test/api/files/${ID}${query}`), { params: Promise.resolve({ id: ID }) });

beforeEach(() => openFile.mockReset());

describe('GET /api/files/[id]', () => {
  it('sends the person to the signed address, and nothing keeps the answer or tells where they came from', async () => {
    openFile.mockResolvedValue({ ok: true, data: { url: 'https://storage.test/signed?token=x' } });
    const response = await get();
    expect(openFile).toHaveBeenCalledWith('the person', ID);
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('https://storage.test/signed?token=x');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
  });

  it('sends a visitor to one of the two sign-in pages, whatever the address asks for', async () => {
    openFile.mockResolvedValue({ ok: false, code: 'UNAUTHENTICATED' });
    const locationOf = async (query: string) => (await get(query)).headers.get('location');
    expect(await locationOf('')).toBe('https://clip.test/login');
    expect(await locationOf('?l=en')).toBe('https://clip.test/en/login');
    expect(await locationOf('?l=//example.com&next=//example.com')).toBe('https://clip.test/login');
  });

  it('gives the same empty answer for a file that is not there and one that is somebody else’s', async () => {
    for (const code of ['NOT_FOUND', 'FORBIDDEN', 'INTERNAL']) {
      openFile.mockResolvedValue({ ok: false, code });
      const response = await get();
      expect(response.status).toBe(404);
      expect(await response.text()).toBe('');
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
  });
});
