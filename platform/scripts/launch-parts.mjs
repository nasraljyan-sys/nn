// What the launch decides, apart from what it does (scripts/launch.mjs), so that it can be tested
// without an account anywhere: tests/unit/launch.test.ts.

/** The closed trial's name on both hosts. */
export const PROJECT = 'laqta-trial';
/** Frankfurt for the database, beside the site itself (`regions` in vercel.json). */
export const REGION = 'eu-central-1';
export const GMAIL = 'smtp.gmail.com';

/** No quotes, brackets or spaces: an address also goes into a statement for the database. */
const EMAIL = /^[^\s@'"\\<>;]+@[^\s@'"\\<>;]+\.[^\s@'"\\<>;]+$/;
const mailHost = (env) => (env.MAIL_HOST ?? '').trim() || GMAIL;

/**
 * The keys the owner keeps in the repository's secrets: what each is, where it is made, and how it looks.
 * A key that is missing or wrong is named with its reason. Its value is never repeated anywhere.
 */
export const KEYS = [
  {
    name: 'SUPABASE_ACCESS_TOKEN',
    what: 'مفتاح حساب Supabase',
    from: 'https://supabase.com/dashboard/account/tokens',
    looks: 'يبدأ بـ sbp_',
    right: (value) => /^sbp_[\w-]{20,}$/.test(value),
  },
  {
    name: 'VERCEL_TOKEN',
    what: 'مفتاح حساب Vercel',
    from: 'https://vercel.com/account/tokens',
    looks: 'حروف وأرقام دون مسافات',
    right: (value) => /^[\w-]{20,}$/.test(value),
  },
  {
    name: 'MAIL_ADDRESS',
    what: 'البريد الذي تُرسل منه لقطة رسائلها',
    from: null,
    looks: 'عنوان بريد كامل',
    right: (value) => EMAIL.test(value),
  },
  {
    name: 'MAIL_PASSWORD',
    what: 'كلمة مرور التطبيق لذلك البريد',
    from: 'https://myaccount.google.com/apppasswords',
    looks: '16 حرفاً يعطيها Google، وليست كلمة مرور البريد نفسها',
    // Google shows it in four groups with spaces between them, and accepts it either way.
    clean: (value, env) => (mailHost(env) === GMAIL ? value.replace(/\s+/g, '') : value.trim()),
    right: (value, env) => mailHost(env) !== GMAIL || /^[a-z]{16}$/i.test(value),
  },
  {
    name: 'TRIAL_CODE',
    what: 'رمز الدخول الذي تعطيه لفريقك',
    from: null,
    looks: '8 أحرف أو أرقام على الأقل، من اختيارك',
    right: (value) => [...value].length >= 8,
  },
];

/** The keys ready to be used, and what is wrong with the others. */
export function readKeys(env) {
  const values = {};
  const problems = [];
  for (const { name, clean = (value) => value.trim(), right } of KEYS) {
    const value = clean(env[name] ?? '', env);
    if (value === '') problems.push({ name, why: 'missing' });
    else if (!right(value, env)) problems.push({ name, why: 'wrong' });
    else values[name] = value;
  }
  // Two that need no answer: the first owner is whoever's address sends the mail, and that address is also
  // the name its server knows it by. A sending service other than Gmail changes the last two.
  values.OWNER_EMAIL = (env.OWNER_EMAIL ?? '').trim() || values.MAIL_ADDRESS;
  values.MAIL_USER = (env.MAIL_USER ?? '').trim() || values.MAIL_ADDRESS;
  values.MAIL_HOST = mailHost(env);
  if (values.OWNER_EMAIL && !EMAIL.test(values.OWNER_EMAIL)) problems.push({ name: 'OWNER_EMAIL', why: 'wrong' });
  return { values, problems };
}

/** JSON with comments, as supabase/config.jsonc is written. Text inside quotes is left alone. */
export const readJsonc = (text) => JSON.parse(text.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, quoted) => quoted ?? ''));

/**
 * The hosted project's settings, from the local ones, so that the two cannot drift apart: password length,
 * confirmation by email, two-step verification and the letters are the same. What differs is what is about
 * this machine: the site's address, the mail server, and the limits. Every request reaches the sign-in service
 * from the site's own server, so a limit there is shared by everybody; the ones that hold back a
 * single person are ours (setting `rate_limits`).
 */
export function hostedSettings(local, { site, mail }) {
  const { $schema, project_id, api, db, storage, auth } = local;
  return {
    $schema,
    project_id,
    api,
    db: { major_version: db.major_version },
    storage,
    auth: {
      ...auth,
      site_url: site,
      additional_redirect_urls: [`${site}/**`],
      rate_limit: { email_sent: 100, sign_in_sign_ups: 300, token_verifications: 300, token_refresh: 1800 },
      email: {
        ...auth.email,
        max_frequency: '60s',
        smtp: {
          enabled: true,
          host: mail.host,
          port: 465,
          user: mail.user,
          // Read from the environment of the one command that sends the settings, and written in no file.
          pass: 'env(SMTP_PASSWORD)',
          admin_email: mail.address,
          sender_name: 'لقطة · Laqta',
        },
      },
    },
  };
}

/** What the site reads from its host (lib/env.server.ts). `secret`: nobody can read it back there afterwards. */
export function siteVariables({ site, supabase, trialCode, cronSecret, mail }) {
  return [
    { name: 'NEXT_PUBLIC_APP_ENV', value: 'staging' },
    { name: 'APP_ORIGIN', value: site },
    { name: 'SUPABASE_URL', value: supabase.url },
    { name: 'SUPABASE_PUBLISHABLE_KEY', value: supabase.publishable },
    { name: 'SUPABASE_SECRET_KEY', value: supabase.secret, secret: true },
    // Readable on purpose: this is where the owner looks it up.
    { name: 'TRIAL_CODE', value: trialCode },
    { name: 'CRON_SECRET', value: cronSecret, secret: true },
    { name: 'MAIL_PROVIDER', value: 'smtp' },
    { name: 'SMTP_HOST', value: mail.host },
    { name: 'SMTP_PORT', value: '465' },
    { name: 'SMTP_USER', value: mail.user },
    { name: 'SMTP_PASSWORD', value: mail.password, secret: true },
    { name: 'MAIL_FROM', value: mail.address },
  ];
}

/** The two keys of the project out of all that it has. The older pair (`legacy`) is not used. */
export function projectKeys(answer) {
  const of = (type) => answer.keys?.find((key) => key.type === type)?.api_key;
  const [publishable, secret] = [of('publishable'), of('secret')];
  return publishable && secret ? { publishable, secret } : null;
}

/**
 * What to do about the agency's owner. Once somebody has signed in as an owner the team is theirs, and the launch
 * leaves it alone. Until then the address may be corrected: a mistyped one would leave nobody able to come in.
 */
export function ownerStep(owners, email) {
  const same = owners.some((owner) => owner.email.toLowerCase() === email.toLowerCase());
  if (owners.length === 0) return 'first';
  return same || owners.length > 1 || owners[0].signed_in ? 'keep' : 'correct';
}

/** The teams that may be used for business: the free plan's terms do not allow it. */
export const paidTeams = (teams) => teams.filter(({ plan }) => plan && plan !== 'hobby');

/** The address people will use: the site's own domain once it has one, and until then the one its host gave it. */
export function siteAddress(domains) {
  const names = domains.filter(({ verified, redirect, gitBranch }) => verified !== false && !redirect && !gitBranch).map(({ name }) => name);
  return `https://${names.find((name) => !name.endsWith('.vercel.app')) ?? names[0] ?? `${PROJECT}.vercel.app`}`;
}

/** What a tool's answer means for the owner, when it is something only they can put right. */
export function adviceFor(tool, output) {
  if (/unauthori[sz]ed|not authori[sz]ed|invalid (access )?token|token[^.\n]{0,40}(is not valid|invalid|expired)|\b401\b/i.test(output)) {
    const key = KEYS.find(({ name }) => name === (tool === 'vercel' ? 'VERCEL_TOKEN' : 'SUPABASE_ACCESS_TOKEN'));
    return `${key.what} لم يُقبل. أنشئ مفتاحاً جديداً من ${key.from} وضعه مكان ${key.name}.`;
  }
  // "Permission denied" alone is the database speaking, not the key.
  if (/forbidden|\b403\b|token[^.\n]{0,40}(permission|scope)/i.test(output)) {
    return tool === 'vercel'
      ? 'مفتاح Vercel لا يصل إلى فريقك. أنشئه من جديد واختر الفريق وكل مشاريعه (All Projects).'
      : 'مفتاح Supabase ينقصه إذن. أنشئه من جديد لكل مشاريع المنظمة وبصلاحية كاملة (Full access). وإن كان كذلك أصلاً فأنشئ مفتاحاً من النوع القديم (Create legacy token) من الصفحة نفسها.';
  }
  if (tool === 'supabase' && /maximum|limit[^.\n]{0,60}(project|free)|free[^.\n]{0,60}limit/i.test(output)) {
    return 'حسابك في Supabase بلغ حد المشاريع المجانية. أوقف مشروعاً لا تحتاجه من لوحته، ثم أعد التشغيل.';
  }
  return null;
}

/** Text with every secret taken out of it, in case a tool repeats one, and every email address: a tool may repeat an earlier one. */
export const conceal = (text, secrets) =>
  secrets.filter((secret) => secret && secret.length >= 6).sort((a, b) => b.length - a.length).reduce((shown, secret) => shown.replaceAll(secret, '•••'), text).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '•••');
