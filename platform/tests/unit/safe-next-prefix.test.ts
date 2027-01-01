import { describe, expect, it } from 'vitest';
import { safeNextPath } from '@/lib/auth/safe-next';
const app = 'http://app.test';
const attacks = ['/ar//evil.example/x', '/en//evil.example/x', '/ar/ar//evil.example/x', '/ar/en//evil.example/x', '/en/ar/ar//evil.example', '/ar///evil.example', 'http://app.test//evil.example/x', 'http://app.test/ar//evil.example/x', 'http://app.test/ar/ar//evil.example/x'];
describe('a language prefix never uncovers another site', () => {
  it.each(attacks)('%s', (value) => {
    // The page cleans the value, then the action cleans it again, and once more for luck.
    let next = safeNextPath(value, app);
    for (let i = 0; i < 4 && next !== null; i += 1) { expect(new URL(next, app).origin).toBe(app); expect(next.startsWith('//')).toBe(false); next = safeNextPath(next, app); }
  });
  it('still keeps ordinary destinations', () => {
    expect(safeNextPath('/en/admin/team')).toBe('/admin/team'); expect(safeNextPath('/ar')).toBe('/'); expect(safeNextPath('/ar/')).toBe('/'); expect(safeNextPath('/english')).toBe('/english'); expect(safeNextPath('/ar/campaigns?q=a//b')).toBe('/campaigns?q=a//b'); expect(safeNextPath('http://app.test/en/brand?tab=1', app)).toBe('/brand?tab=1');
  });
});
