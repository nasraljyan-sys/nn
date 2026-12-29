import { NextResponse, type NextRequest } from 'next/server';
import { readCover } from '@/lib/supabase/system';

/**
 * The cover of a campaign, for anybody: `/api/covers/<file>`. It is the one stored file that this
 * application ever shows. The database answers only for a picture that is some campaign's cover at
 * this moment, so a file nobody has allowed in public has no address here, whatever is asked.
 *
 * The pages show it through next/image, made small. A cover that is taken away leaves the pages
 * within half a minute; a copy already made may answer at its own address for a few hours more.
 */
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function GET(_request: NextRequest, { params }: { params: Promise<{ file: string }> }): Promise<NextResponse> {
  const { file } = await params;
  const cover = uuid.test(file) ? await readCover(file) : null;
  if (!cover) return new NextResponse(null, { status: 404, headers: { 'cache-control': 'no-store' } });
  return new NextResponse(cover.picture, {
    headers: {
      'content-type': cover.mime,
      'cache-control': 'public, max-age=600, s-maxage=600',
      // Somebody's upload, opened by itself in a browser: a picture and nothing that runs.
      'content-security-policy': "default-src 'none'; sandbox",
      'x-content-type-options': 'nosniff',
    },
  });
}
