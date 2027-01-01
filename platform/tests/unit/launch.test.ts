// What the launch decides before it touches anything: which keys it takes, what it tells each host, and
// that nothing secret is printed. The launch itself is tried by running it (docs/LAUNCH-GUIDE.md).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hiddenFields } from '../../scripts/check-site.mjs';
import { adviceFor, conceal, hostedSettings, ownerStep, paidTeams, projectKeys, readJsonc, readKeys, siteAddress, siteVariables } from '../../scripts/launch-parts.mjs';

const right = {
  SUPABASE_ACCESS_TOKEN: `sbp_${'a'.repeat(40)}`,
  VERCEL_TOKEN: `vcp_${'b'.repeat(24)}`,
  MAIL_ADDRESS: 'agency@example.test',
  MAIL_PASSWORD: 'abcd efgh ijkl mnop',
  TRIAL_CODE: 'laqta2027',
};
const mail = { host: 'smtp.gmail.com', user: 'agency@example.test', password: 'abcdefghijklmnop', address: 'agency@example.test' };

describe('the keys', () => {
  it('takes the five as they are pasted, and fills in the rest', () => {
    const { values, problems } = readKeys({ ...right, TRIAL_CODE: ' laqta2027\n' });
    expect(problems).toEqual([]);
    expect(values).toMatchObject({ MAIL_PASSWORD: 'abcdefghijklmnop', TRIAL_CODE: 'laqta2027', OWNER_EMAIL: right.MAIL_ADDRESS, MAIL_USER: right.MAIL_ADDRESS, MAIL_HOST: 'smtp.gmail.com' });
  });

  it('names what is missing, all at once', () => {
    expect(readKeys({}).problems).toEqual(Object.keys(right).map((name) => ({ name, why: 'missing' })));
  });

  it.each([
    ['SUPABASE_ACCESS_TOKEN', 'eyJhbGciOiJIUzI1NiJ9.of.another.kind'],
    ['VERCEL_TOKEN', 'two words'],
    ['MAIL_ADDRESS', "o'brien@example.test"],
    ['MAIL_ADDRESS', 'example.test'],
    ['MAIL_PASSWORD', 'the-password-of-the-mailbox'],
    ['TRIAL_CODE', '1234567'],
    ['OWNER_EMAIL', "x'); drop table public.settings; --@example.test"],
  ])('refuses a %s that cannot be right', (name, value) => {
    expect(readKeys({ ...right, [name]: value }).problems).toEqual([{ name, why: 'wrong' }]);
  });

  it('takes any password for a sending service that is not Gmail', () => {
    const { values, problems } = readKeys({ ...right, MAIL_HOST: 'smtp.example.test', MAIL_USER: 'sender', MAIL_PASSWORD: ' re_1234 5678 ', OWNER_EMAIL: 'owner@example.test' });
    expect(problems).toEqual([]);
    expect(values).toMatchObject({ MAIL_HOST: 'smtp.example.test', MAIL_USER: 'sender', MAIL_PASSWORD: 're_1234 5678', OWNER_EMAIL: 'owner@example.test' });
  });
});

describe("the hosted database's settings", () => {
  const local = readJsonc(readFileSync('supabase/config.jsonc', 'utf8'));
  const hosted = hostedSettings(local, { site: 'https://laqta.example.test', mail });

  it('keeps every safeguard of the local one', () => {
    expect(hosted.auth).toMatchObject({
      minimum_password_length: 12,
      enable_anonymous_sign_ins: false,
      enable_refresh_token_rotation: true,
      email: { enable_confirmations: true, double_confirm_changes: true, secure_password_change: true, template: local.auth.email.template },
      sms: { enable_signup: false },
      mfa: local.auth.mfa,
    });
    expect(hosted.api).toEqual(local.api);
    expect(hosted.api.schemas).toEqual(['public']);
    expect(hosted.storage).toEqual(local.storage);
  });

  it("knows the site's address and nobody else's, and slows its emails down", () => {
    expect(hosted.auth.site_url).toBe('https://laqta.example.test');
    expect(hosted.auth.additional_redirect_urls).toEqual(['https://laqta.example.test/**']);
    expect(hosted.auth.email.max_frequency).toBe('60s');
    expect(hosted.auth.rate_limit.email_sent).toBeLessThanOrEqual(100);
    expect(JSON.stringify(hosted)).not.toMatch(/127\.0\.0\.1|localhost/);
  });

  it("names where the mail server's password is, and does not hold it", () => {
    expect(hosted.auth.email.smtp).toMatchObject({ enabled: true, host: 'smtp.gmail.com', port: 465, pass: 'env(SMTP_PASSWORD)' });
    expect(JSON.stringify(hosted)).not.toContain(mail.password);
  });

  it('loads no example data', () => {
    expect(hosted.db).toEqual({ major_version: 17 });
  });
});

describe('what the site is told', () => {
  const variables = siteVariables({ site: 'https://laqta.example.test', supabase: { url: 'https://ref.example.test', publishable: 'sb_publishable_1', secret: 'sb_secret_1' }, trialCode: 'laqta2027', cronSecret: 'c'.repeat(64), mail });
  const of = (name: string) => variables.find((variable) => variable.name === name);

  it('is a closed trial, never the open site', () => {
    expect(of('NEXT_PUBLIC_APP_ENV')?.value).toBe('staging');
    expect(of('TRIAL_CODE')?.value).toBe('laqta2027');
    expect(of('DEMO_CAMPAIGNS')).toBeUndefined();
  });

  it('is every variable of a hosted site, by the name the site reads', () => {
    const known = readFileSync('.env.example', 'utf8');
    for (const { name } of variables) expect(known).toMatch(new RegExp(`^#? ?${name}=`, 'm'));
  });

  it('cannot be read back when it opens the data, the mailbox or the schedule', () => {
    expect(variables.filter(({ secret }) => secret).map(({ name }) => name)).toEqual(['SUPABASE_SECRET_KEY', 'CRON_SECRET', 'SMTP_PASSWORD']);
  });
});

describe('the hosts’ answers', () => {
  it('takes the new pair of keys and never the older one', () => {
    const legacy = { type: 'legacy', name: 'service_role', api_key: 'eyJ' };
    expect(projectKeys({ keys: [legacy, { type: 'publishable', api_key: 'p' }, { type: 'secret', api_key: 's' }] })).toEqual({ publishable: 'p', secret: 's' });
    expect(projectKeys({ keys: [legacy] })).toBeNull();
    expect(projectKeys({})).toBeNull();
  });

  it('goes only to a team that may be used for business', () => {
    expect(paidTeams([{ slug: 'free', plan: 'hobby' }, { slug: 'agency', plan: 'pro' }, { slug: 'unknown' }])).toEqual([{ slug: 'agency', plan: 'pro' }]);
  });

  it.each([
    ['nothing yet', [], 'https://laqta-trial.vercel.app'],
    ['the name the host gave', [{ name: 'laqta-trial-abc.vercel.app', verified: true }], 'https://laqta-trial-abc.vercel.app'],
    ["the site's own domain first", [{ name: 'laqta-trial.vercel.app', verified: true }, { name: 'laqta.example', verified: true }], 'https://laqta.example'],
    ['a domain that is not proven yet', [{ name: 'laqta.example', verified: false }, { name: 'laqta-trial.vercel.app', verified: true }], 'https://laqta-trial.vercel.app'],
    ['one that only leads elsewhere', [{ name: 'www.laqta.example', verified: true, redirect: 'laqta.example' }, { name: 'laqta.example', verified: true }], 'https://laqta.example'],
  ])('finds the address: %s', (_, domains, address) => {
    expect(siteAddress(domains)).toBe(address);
  });

  it.each([
    ['supabase', 'Unexpected error retrieving projects: {"message":"Unauthorized"}', 'SUPABASE_ACCESS_TOKEN'],
    ['vercel', 'Error: The token provided via VERCEL_TOKEN environment variable is not valid.', 'VERCEL_TOKEN'],
    ['supabase', 'unexpected status 403: Forbidden resource', 'Full access'],
    ['vercel', 'Error: Not authorized (403) forbidden', 'VERCEL_TOKEN'],
    ['supabase', 'The following organization members have reached their maximum limits for the number of active free projects', 'المشاريع المجانية'],
  ])('says what to do about it: %s, %s', (name, output, expected) => {
    expect(adviceFor(name, output)).toContain(expected);
  });

  it('does not blame a key for what the database refused, or for a build that broke', () => {
    expect(adviceFor('supabase', 'ERROR: permission denied for schema internal (SQLSTATE 42501)')).toBeNull();
    expect(adviceFor('vercel', 'Command "npm run build" exited with 1')).toBeNull();
  });
});

describe('the agency’s owner', () => {
  const owner = (email: string, signed_in = false) => ({ email, signed_in });
  it('is made once, and corrected only while nobody has come in', () => {
    expect(ownerStep([], 'a@example.test')).toBe('first');
    expect(ownerStep([owner('wrong@example.test')], 'a@example.test')).toBe('correct');
    expect(ownerStep([owner('A@Example.test')], 'a@example.test')).toBe('keep');
    expect(ownerStep([owner('wrong@example.test', true)], 'a@example.test')).toBe('keep');
    expect(ownerStep([owner('wrong@example.test'), owner('b@example.test', true)], 'a@example.test')).toBe('keep');
  });
});

describe('what is printed', () => {
  it('holds no secret, not even one that contains another', () => {
    expect(conceal('postgres://u:abcdef-long@h, key abcdef', ['abcdef', 'abcdef-long'])).toBe('postgres://u:•••@h, key •••');
  });

  it('holds no email address, not even one the launch was never told', () => {
    expect(conceal('remote: "first.one+x@example.test"', [])).toBe('remote: "•••"');
  });

  it('is left alone when there is nothing to hide', () => {
    expect(conceal('ok', ['', 'ok'])).toBe('ok');
  });
});

describe("the door's form, as a browser without scripts sends it", () => {
  it('takes the hidden fields, whatever the order of their attributes', () => {
    const form = '<form><input type="hidden" name="$ACTION_REF_1"/><input name="next" value="/a?b=1&amp;c=&quot;2&quot;" type="hidden"/><input type="text" name="trial_code"/></form>';
    expect(hiddenFields(form)).toEqual([
      ['$ACTION_REF_1', ''],
      ['next', '/a?b=1&c="2"'],
    ]);
  });
});
