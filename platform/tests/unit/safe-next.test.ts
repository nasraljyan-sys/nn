import { describe, expect, it } from 'vitest';
import { localeOfPath, safeNextPath } from '@/lib/auth/safe-next';

describe('safeNextPath', () => {
  it('keeps paths inside the application', () => {
    expect(safeNextPath('/brand')).toBe('/brand');
    // The language prefix is removed: the redirect adds the right one back.
    expect(safeNextPath('/en/admin/team')).toBe('/admin/team');
    expect(safeNextPath('/ar')).toBe('/');
    expect(safeNextPath('/english')).toBe('/english');
    expect(safeNextPath('/invite/abc?x=1')).toBe('/invite/abc?x=1');
  });

  it.each([
    'https://example.com',
    '//example.com',
    '/\\example.com',
    '\\\\example.com',
    'javascript:alert(1)',
    'brand',
    '/brand\nSet-Cookie: x=1',
    '/%2F%2Fexample.com',
    '/@example.com:80//x',
    '',
    ' /brand',
  ])('refuses %j', (value) => {
    const result = safeNextPath(value);
    // Either refused, or reduced to a plain path on this site.
    if (result !== null) {
      expect(result.startsWith('/')).toBe(true);
      expect(result.startsWith('//')).toBe(false);
      expect(new URL(result, 'http://app.test').origin).toBe('http://app.test');
      expect(result).not.toMatch(/[\r\n\\]/);
    }
  });

  it('refuses the three clearest attacks outright', () => {
    expect(safeNextPath('https://example.com')).toBeNull();
    expect(safeNextPath('//example.com')).toBeNull();
    expect(safeNextPath('/\\example.com')).toBeNull();
  });

  it('accepts a full address only when it is this application', () => {
    expect(safeNextPath('http://app.test/en/brand?tab=1', 'http://app.test')).toBe('/brand?tab=1');
    expect(safeNextPath('http://app.test.evil.example/brand', 'http://app.test')).toBeNull();
    expect(safeNextPath('http://app.test:8080/brand', 'http://app.test')).toBeNull();
    expect(safeNextPath('http://app.test/brand')).toBeNull(); // no origin given: paths only
  });

  it('treats missing values as "no destination"', () => {
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath(undefined)).toBeNull();
  });
});

describe('localeOfPath', () => {
  it('reads the language only when the path carries a prefix', () => {
    expect(localeOfPath('/en/brand')).toBe('en');
    expect(localeOfPath('/en')).toBe('en');
    expect(localeOfPath('/ar/brand')).toBe('ar');
    expect(localeOfPath('/brand')).toBeNull();
    expect(localeOfPath('/english')).toBeNull();
    expect(localeOfPath('https://elsewhere.example/en/brand', 'http://app.test')).toBeNull();
  });
});
