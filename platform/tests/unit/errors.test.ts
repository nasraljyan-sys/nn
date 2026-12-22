import { describe, expect, it } from 'vitest';
import { errorCodeOf, errorCodes } from '@/lib/errors';
import ar from '@/lib/i18n/messages/ar.json';
import en from '@/lib/i18n/messages/en.json';

describe('error codes', () => {
  it('recognises the codes the database raises', () => {
    expect(errorCodeOf('FORBIDDEN')).toBe('FORBIDDEN');
    expect(errorCodeOf('LAST_OWNER')).toBe('LAST_OWNER');
    expect(errorCodeOf('  NOT_FOUND  ')).toBe('NOT_FOUND');
  });

  it('never passes database text through to the interface', () => {
    for (const raw of [
      'duplicate key value violates unique constraint "memberships_user_id_org_id_key"',
      'permission denied for table ledger_entries',
      'relation "public.secret" does not exist',
      '',
      null,
      undefined,
    ]) {
      expect(errorCodeOf(raw)).toBe('INTERNAL');
    }
  });

  it('has a sentence in both languages for every code', () => {
    for (const code of errorCodes) {
      expect((ar.errors as Record<string, string>)[code], `ar ${code}`).toBeTruthy();
      expect((en.errors as Record<string, string>)[code], `en ${code}`).toBeTruthy();
    }
  });
});
