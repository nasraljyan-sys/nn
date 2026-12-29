import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { messages } from '@/lib/i18n/messages';
import { renderWithTexts } from './with-texts';

// The application's link needs the framework's router, which a unit test does not have.
// A plain anchor stands in for it: what is checked here is where the screen points and what
// it says; putting the language in front of the address is the link's own work.
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return {
    Link: ({ href, className, children }: { href: string; className?: string; children?: ReactNode }) => react.createElement('a', { href, className }, children),
  };
});
const { default: PanelError } = await import('@/app/[locale]/(panel)/error');
const { default: SiteError } = await import('@/app/[locale]/(site)/error');
const { default: GlobalError } = await import('@/app/global-error');

const render = (locale: 'ar' | 'en', error: unknown) => renderWithTexts(locale, createElement(PanelError, { error, retry: () => {} }));

describe('the error screen', () => {
  it('says that the page could not be shown and offers to try again, in both languages', () => {
    for (const locale of ['ar', 'en'] as const) {
      const html = render(locale, new Error('boom'));
      expect(html, locale).toContain(messages[locale].panel.error.title);
      expect(html, locale).toContain(messages[locale].errors.INTERNAL);
      expect(html, locale).toContain(messages[locale].panel.error.retry);
    }
  });

  it('is a page of its own: one main region, one heading, one button', () => {
    const html = render('en', new Error('boom'));
    expect(html.match(/<main /g)).toHaveLength(1);
    expect(html).toContain('<main id="main"');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html.match(/<button /g)).toHaveLength(1);
    expect(html).toContain('<button type="button"');
  });

  it('stands inside the main region of the public site’s frame, not beside it', () => {
    const html = renderWithTexts('ar', createElement(SiteError, { error: new Error('boom'), retry: () => {} }));
    expect(html).not.toMatch(/<main|id="main"/);
    expect(html).toContain(messages.ar.panel.error.title);
    expect(html).toContain('<a href="/"');
  });

  it('is a whole document of its own when even the frame failed, in both languages and with nothing of the error', () => {
    const html = renderWithTexts('ar', createElement(GlobalError, { error: new Error('relation "public.ledger_entries"'), retry: () => {} }));
    expect(html).toMatch(/^<html lang="ar" dir="rtl">/);
    for (const locale of ['ar', 'en'] as const) for (const words of [messages[locale].panel.error.title, messages[locale].errors.INTERNAL, messages[locale].panel.error.retry]) expect(html).toContain(words);
    expect(html).not.toContain('ledger_entries');
  });

  it('keeps a way out for when trying again does not help: the start page, as on the "not found" page', () => {
    for (const locale of ['ar', 'en'] as const) {
      const html = render(locale, new Error('boom'));
      expect(html.match(/<a /g), locale).toHaveLength(1);
      expect(html, locale).toContain('<a href="/"');
      expect(html, locale).toContain(messages[locale].notFound.home);
      // Trying again is offered first.
      expect(html.indexOf('<button '), locale).toBeLessThan(html.indexOf('<a '));
    }
  });

  it('shows nothing of the error itself', () => {
    const secret = 'relation "public.ledger_entries" does not exist';
    const error = Object.assign(new Error(secret), { digest: 'DIGEST-1234567', code: '42P01', details: secret, hint: secret });
    for (const thrown of [error, secret, { message: secret, digest: 'DIGEST-1234567' }, null, undefined, 42]) {
      const html = render('en', thrown);
      expect(html).not.toContain('ledger_entries');
      expect(html).not.toContain('DIGEST');
      expect(html).not.toContain('42P01');
      expect(html).toBe(render('en', new Error('another')));
    }
  });
});
