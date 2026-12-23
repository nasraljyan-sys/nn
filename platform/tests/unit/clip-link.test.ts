import { describe, expect, it } from 'vitest';
import { readClipLink } from '@/lib/clips/link';
import { clipLinks } from '../../supabase/tests/clip-links';

// BR-3.2: the same list the database's reader is tested against. This one only gives the
// submit form an early answer, and must never say anything the database would not.

const rows = clipLinks.flatMap(({ id, input, expect: expected, sqlOnly }) => (sqlOnly || input === null ? [] : [{ id, input, expected }]));

describe('BR-3.2 reading the address of a clip, as the database reads it', () => {
  it('is asked about every row of the shared list but the one only the database can be handed', () => {
    expect(rows).toHaveLength(clipLinks.length - 1);
    expect(rows.length).toBeGreaterThanOrEqual(149);
  });

  it.each(rows)('$id', ({ input, expected }) => {
    expect(readClipLink(input)).toEqual(
      'problem' in expected
        ? { ok: false, problem: expected.problem }
        : { ok: true, platform: expected.platform, videoId: expected.videoId, handle: expected.handle },
    );
  });
});
