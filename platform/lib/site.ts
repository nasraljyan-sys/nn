import 'server-only';

/**
 * Facts about the agency that the public site prints: the commercial registration number
 * and the direct contact details. They are configuration, not code — and until the owner
 * supplies them the site says so outside production and prints nothing in production,
 * rather than inventing a value.
 */
function read(name: string, pattern: RegExp): string | null {
  const value = process.env[name]?.trim();
  return value && pattern.test(value) ? value : null;
}

export function siteFacts() {
  return {
    commercialRegistration: read('SITE_CR_NUMBER', /^[0-9]{6,15}$/),
    contactEmail: read('SITE_CONTACT_EMAIL', /^[^@\s]+@[^@\s]+\.[^@\s]+$/),
    contactPhone: read('SITE_CONTACT_PHONE', /^\+?[0-9 ]{6,20}$/),
  };
}

/** The date the legal drafts were last edited. */
export const LEGAL_UPDATED_AT = '2026-12-22';
