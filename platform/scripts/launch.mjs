// Puts the closed trial on the internet, and renews it each time it runs again (decision D16).
//
//   npm run launch
//
// GitHub runs it (.github/workflows/closed-trial.yml) with the keys that the owner keeps in the repository's
// secrets; docs/LAUNCH-GUIDE.md tells the owner what they are. It makes what is missing and keeps what is there,
// so running it twice does no harm. The order matters: nothing is made before every key has been tried, and
// the database is ready before the site that needs it.
//
// It only ever touches one project on each host, both called `laqta-trial`, and it never makes anything in an
// account that pays by the project. What it prints is public, like the repository: no key, address or code.
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { createTransport } from 'nodemailer';
import { checkSite } from './check-site.mjs';
import { adviceFor, conceal, GMAIL, hostedSettings, KEYS, ownerStep, paidTeams, PROJECT, projectKeys, readJsonc, readKeys, REGION, siteAddress, siteVariables } from './launch-parts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** What stops the launch, in the owner's words. `detail` is for whoever mends it. */
class Stop extends Error {
  constructor(message, detail = '') {
    super(message);
    this.detail = detail;
  }
}
/** Not one key is there: the trial has not been set up yet, and that is nobody's mistake. */
class NothingYet extends Stop {}

const hidden = [];
/** From here on these are printed nowhere, and GitHub takes them out of its public record as well. */
function hide(...values) {
  for (const value of values.filter(Boolean)) {
    hidden.push(value);
    if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${value}`);
  }
}
const say = (line) => console.log(conceal(line, hidden));
const title = (text) => say(`\n${text}`);
const done = (text) => say(`  ✓ ${text}`);

/** Runs a host's own tool and returns what it answers. The tool is given its own key, and nothing else of ours. */
function tool(name, args, { input = '', cwd, env = {}, minutes = 3 } = {}) {
  const machine = ['PATH', 'HOME', 'TMPDIR', 'LANG', 'HTTPS_PROXY', 'NO_PROXY', 'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'PGSSLROOTCERT'];
  const known = Object.fromEntries(machine.filter((key) => process.env[key]).map((key) => [key, process.env[key]]));
  return new Promise((resolve, reject) => {
    const child = spawn(name, args, { cwd, env: { ...known, CI: '1', ...env }, timeout: minutes * 60_000 });
    let [answer, remarks] = ['', ''];
    child.stdout.setEncoding('utf8').on('data', (text) => (answer += text));
    child.stderr.setEncoding('utf8').on('data', (text) => (remarks += text));
    child.on('error', (error) => reject(new Stop(`الأداة ${name} غير موجودة على هذا الجهاز.`, error.message)));
    child.on('close', (code) => {
      if (code === 0) return resolve(answer);
      const all = `${remarks}\n${answer}`.trim();
      reject(new Stop(adviceFor(name, all) ?? `لم ينجح الأمر: ${name} ${args.slice(0, 2).join(' ')}.`, all.slice(-6000)));
    });
    // A tool that has already given up does not read what it is sent.
    child.stdin.on('error', () => undefined).end(input);
  });
}

function read(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Stop('أجابت إحدى الأداتين بما لا يُفهم.', text.slice(0, 2000));
  }
}

/** Whether the address shows what was just deployed: nothing older knows the new secret. */
async function showsNew(origin, cronSecret) {
  for (const until = Date.now() + 45_000; ; await pause(3000)) {
    const answer = await fetch(`${origin}/api/v1/cron/upkeep`, { method: 'POST', redirect: 'manual', headers: { authorization: `Bearer ${cronSecret}` }, signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (answer && answer.status !== 404) return true;
    if (Date.now() > until) return false;
  }
}

async function launch(work) {
  // ── The keys, before anything is made ────────────────────────────────────────────────
  title('المفاتيح');
  const { values: keys, problems } = readKeys(process.env);
  hide(keys.SUPABASE_ACCESS_TOKEN, keys.VERCEL_TOKEN, keys.MAIL_PASSWORD, keys.TRIAL_CODE, keys.MAIL_ADDRESS, keys.OWNER_EMAIL, keys.MAIL_USER);
  if (problems.length > 0) {
    const lines = problems.map(({ name, why }) => {
      const { what, looks, from } = KEYS.find((key) => key.name === name) ?? { what: 'بريد المالك', looks: 'عنوان بريد كامل' };
      return `- ${name} (${what}): ${why === 'missing' ? 'غير موجود' : `شكله غير صحيح. المطلوب: ${looks}`}${from ? `. من ${from}` : ''}`;
    });
    if (KEYS.every(({ name }) => problems.some((problem) => problem.name === name && problem.why === 'missing'))) throw new NothingYet(`لم توضع المفاتيح بعد، فلم يُطلق شيء. المطلوب:\n${lines.join('\n')}`);
    throw new Stop(`مفاتيح تنقص أو تحتاج تصحيحاً:\n${lines.join('\n')}`);
  }
  done('كلها موجودة وشكلها صحيح');

  const mail = { host: keys.MAIL_HOST, user: keys.MAIL_USER, password: keys.MAIL_PASSWORD, address: keys.MAIL_ADDRESS };
  const post = createTransport({ host: mail.host, port: 465, secure: true, auth: { user: mail.user, pass: mail.password }, connectionTimeout: 20_000, greetingTimeout: 20_000, socketTimeout: 30_000 });
  await post.verify().catch((error) => {
    if (error.code !== 'EAUTH') throw new Stop('خادم البريد لم يستجب. أعد التشغيل بعد دقائق.', error.message);
    throw new Stop(mail.host === GMAIL ? 'رفض Gmail الدخول. تأكد أن MAIL_ADDRESS هو البريد الذي أنشأت منه كلمة مرور التطبيق، أو أنشئ واحدة جديدة من https://myaccount.google.com/apppasswords وضعها في MAIL_PASSWORD.' : 'رفض خادم البريد كلمة المرور.', error.message);
  });
  post.close();
  done('قبل خادم البريد الدخول');

  const supabase = (args, options = {}) =>
    tool('supabase', [...args, '--output-format', 'json'], { ...options, env: { SUPABASE_ACCESS_TOKEN: keys.SUPABASE_ACCESS_TOKEN, DO_NOT_TRACK: '1', ...options.env } });
  const vercel = (args, options = {}) => tool('vercel', args, { ...options, env: { VERCEL_TOKEN: keys.VERCEL_TOKEN, VERCEL_TELEMETRY_DISABLED: '1' } });
  const listed = async () => read(await supabase(['projects', 'list'])).projects.filter((project) => project.name === PROJECT);
  let [project, second] = await listed();
  done('قبل Supabase المفتاح');

  const teams = paidTeams(read(await vercel(['teams', 'list', '--json', '--limit', '100'])).teams);
  if (teams.length === 0) {
    throw new Stop('لا يصل المفتاح إلى فريق بخطة Pro في Vercel، والخطة المجانية لا تسمح بالاستخدام التجاري. ابدأ تجربة Pro المجانية (14 يوماً دون بطاقة) من قائمة الفرق في Vercel، ثم أنشئ المفتاح لذلك الفريق. وإن كانت التجربة بدأت في فريق باسم آخر فأنشئ المفتاح لذلك الفريق.');
  }
  done('قبل Vercel المفتاح، وخطة الفريق تسمح بالاستخدام التجاري');

  // ── The database's project ───────────────────────────────────────────────────────────
  title('قاعدة البيانات');
  if (second) throw new Stop(`في حسابك أكثر من مشروع Supabase باسم ${PROJECT}. أبقِ واحداً وغيّر اسم الآخر، ثم أعد التشغيل.`);
  if (!project) {
    const { organizations } = read(await supabase(['orgs', 'list']));
    if (organizations.length === 0) throw new Stop('لا منظمة في حسابك في Supabase بعد. أنشئ واحدة بالخطة المجانية (Free) من https://supabase.com/dashboard/new ثم أعد التشغيل.');
    let home = null;
    for (const { id, slug } of organizations) {
      const answer = await fetch(`https://api.supabase.com/v1/organizations/${slug ?? id}`, { headers: { authorization: `Bearer ${keys.SUPABASE_ACCESS_TOKEN}` } });
      if (answer.ok && (await answer.json()).plan === 'free') home ??= slug ?? id;
    }
    // In a paid organisation every project adds to the bill, and nobody agreed to that here.
    if (!home) throw new Stop('منظمتك في Supabase ليست على الخطة المجانية، ومشروع جديد فيها قد يزيد فاتورتك، فلم أنشئه. أنشئ منظمة بالخطة المجانية (Free) من https://supabase.com/dashboard/new واشملها بالمفتاح، ثم أعد التشغيل.');
    const password = `p${randomBytes(24).toString('hex')}`;
    hide(password);
    // Nobody keeps this password: the tools come in with the account's key, and it can be reset in the project's settings.
    await supabase(['projects', 'create', PROJECT, '--org-id', home, '--db-password', password, '--region', REGION, '--yes'], { minutes: 5 });
    done('أُنشئ المشروع في فرانكفورت');
  }
  for (const until = Date.now() + 10 * 60_000; ; await pause(10_000)) {
    [project] = await listed();
    if (project?.status === 'ACTIVE_HEALTHY') break;
    if (['INACTIVE', 'PAUSING', 'PAUSED'].includes(project?.status)) throw new Stop(`مشروع ${PROJECT} في Supabase متوقف. افتحه من لوحته واضغط Restore، ثم أعد التشغيل.`);
    if (project?.status === 'INIT_FAILED') throw new Stop(`لم يكتمل إنشاء مشروع ${PROJECT} عند Supabase، ولا بيانات فيه. احذفه من لوحته: Project Settings ثم General ثم Delete project، وأعد التشغيل ليُنشأ من جديد.`);
    if (Date.now() > until) throw new Stop('لم يجهز مشروع Supabase خلال عشر دقائق. أعد التشغيل بعد قليل.', `status: ${project?.status}`);
  }
  const { ref } = project;
  const target = `--remote=${ref}`;
  hide(ref);
  // A new project can be running for a moment before its keys are there.
  let found = null;
  for (const until = Date.now() + 2 * 60_000; !found; await pause(5000)) {
    found = projectKeys(read(await supabase(['projects', 'api-keys', target, '--reveal'])));
    if (found || Date.now() > until) break;
  }
  if (!found) throw new Stop('مشروع Supabase بلا المفتاحين الجديدين (publishable وsecret). أنشئهما من صفحة API Keys في لوحته، ثم أعد التشغيل.');
  hide(found.secret, found.publishable);
  const connection = { url: `https://${ref}.supabase.co`, ...found };
  done('المشروع يعمل، ومفاتيحه معروفة');

  // ── The site's project, and with it the address everything else is told ──────────────
  title('الاستضافة');
  let team = null;
  for (const { slug } of teams) {
    team ??= await vercel(['project', 'inspect', PROJECT, '--json', '--scope', slug]).then(() => slug, () => null);
  }
  const inTeam = (args, options) => vercel([...args, '--scope', team], options);
  if (!team) {
    team = teams[0].slug;
    await inTeam(['project', 'create', PROJECT]);
    done('أُنشئ مشروع الموقع');
  }
  // The site is sent as a plain folder: with the repository's history in it, Vercel refuses a deployment whose
  // last author is not a member of the team.
  const site = path.join(work, 'site');
  const base = path.join(work, 'database');
  mkdirSync(site);
  const archive = path.join(work, 'site.tar');
  execFileSync('git', ['archive', '--format=tar', `--output=${archive}`, 'HEAD:platform'], { cwd: path.resolve(root, '..') });
  execFileSync('tar', ['-xf', archive, '-C', site]);
  cpSync(path.join(site, 'supabase'), path.join(base, 'supabase'), { recursive: true });
  await inTeam(['link', '--yes', '--project', PROJECT], { cwd: site });
  const { domains } = read(await inTeam(['api', `/v9/projects/${PROJECT}/domains`], { cwd: site }));
  let origin = siteAddress(domains);
  done('المشروع يعمل، وعنوانه معروف');

  // ── What is in the database ──────────────────────────────────────────────────────────
  title('محتوى القاعدة وإعداداتها');
  const sql = async (statement) => read(await supabase(['db', 'query', target, '--yes', statement]));
  const [{ foreign }] = await sql(`select to_regclass('supabase_migrations.schema_migrations') is null and exists (select 1 from pg_catalog.pg_tables where schemaname = 'public') as "foreign"`);
  if (foreign) throw new Stop(`مشروع ${PROJECT} في Supabase فيه جداول ليست من لقطة، فلم ألمسه. غيّر اسمه من لوحته ليُنشأ مشروع جديد، ثم أعد التشغيل.`);
  await supabase(['db', 'push', target, '--yes', '--workdir', base], { minutes: 15 });
  const steps = readdirSync(path.join(base, 'supabase', 'migrations')).filter((file) => file.endsWith('.sql')).length;
  const [{ applied }] = await sql('select count(*)::int as applied from supabase_migrations.schema_migrations');
  if (applied !== steps) throw new Stop('القاعدة ليست على آخر إصدار بعد تركيبها.', `${applied} of ${steps} migrations`);
  done(`ركّبت الجداول والقواعد (${steps} ملفاً)`);
  // Emails go out, and one file is no larger than the free plan stores (50 MB); a smaller limit set by the owner stays.
  await sql(`update public.settings set value = '"smtp"' where key = 'email_provider' and value <> '"smtp"'`);
  await sql(`update public.settings set value = value || '{"video": 50}' where key = 'upload_limits_mb' and (value ->> 'video')::int > 50`);
  /** The sign-in service: its rules are those of the local copy; it is told the site's address and how to send mail. */
  const tellSignIn = async () => {
    writeFileSync(path.join(base, 'supabase', 'config.jsonc'), JSON.stringify(hostedSettings(readJsonc(readFileSync(path.join(site, 'supabase', 'config.jsonc'), 'utf8')), { site: origin, mail }), null, 2));
    await supabase(['config', 'push', target, '--yes', '--workdir', base], { env: { SMTP_PASSWORD: mail.password } });
  };
  await tellSignIn();
  done('ضبطت الدخول وكلمات المرور والبريد');

  // ── The site itself ──────────────────────────────────────────────────────────────────
  title('الموقع');
  const cronSecret = randomBytes(32).toString('hex');
  hide(cronSecret);
  const store = async ({ name, value, secret }) => {
    await inTeam(['env', 'add', name, '--environment', 'production', secret ? '--sensitive' : '--no-sensitive', '--force', '--yes'], { cwd: site, input: value });
  };
  for (const variable of siteVariables({ site: origin, supabase: connection, trialCode: keys.TRIAL_CODE, cronSecret, mail })) await store(variable);
  done('حفظت إعداداته');
  const deploy = async () => {
    try {
      // `--force`: a new version even when only its settings have changed, such as the entry code.
      return read(await inTeam(['deploy', '--prod', '--force', '--yes', '--json'], { cwd: site, minutes: 20 }));
    } catch (error) {
      const failed = error.detail?.match(/"url": "(https:[^"]+)"/)?.[1];
      if (!failed) throw error;
      const log = await inTeam(['inspect', failed, '--logs']).catch((answer) => answer.detail);
      throw new Stop('لم يكتمل بناء الموقع عند Vercel. إن كانت له نسخة سابقة فهي ما زالت تعمل.', log.split('\n').slice(-80).join('\n'));
    }
  };
  let { url, productionUrl } = await deploy();
  if (domains.length === 0 && productionUrl && new URL(productionUrl).origin !== origin) {
    // The host names a new site only when it is first published, and the name was not the one expected:
    // tell both sides, and build once more with it.
    origin = new URL(productionUrl).origin;
    await tellSignIn();
    await store({ name: 'APP_ORIGIN', value: origin });
    ({ url } = await deploy());
  }
  // Once somebody has gone back to an earlier version by hand, the host goes on showing that one until it is told
  // otherwise.
  if (!(await showsNew(origin, cronSecret))) await inTeam(['promote', url, '--yes', '--timeout', '5m'], { cwd: site, minutes: 6 });
  done('نُشر');

  title('فحص الموقع من الخارج');
  const results = await checkSite(origin, { trialCode: keys.TRIAL_CODE, cronSecret });
  const wrong = results.filter(({ ok }) => !ok).map((result) => `${result.what}: ${result.found}`);
  for (const { what, ok } of results) if (ok) done(what);
  if (wrong.length > 0) throw new Stop('نُشر الموقع، لكن فحصاً أو أكثر لم ينجح.', wrong.join('\n'));

  // ── The first owner ──────────────────────────────────────────────────────────────────
  title('مالك الوكالة');
  const owners = await sql(`select u.email::text, u.last_sign_in_at is not null as signed_in from public.memberships m join auth.users u on u.id = m.user_id where 'agency_owner' = any(m.roles)`);
  const step = ownerStep(owners, keys.OWNER_EMAIL);
  if (step !== 'keep') {
    const admin = createClient(connection.url, connection.secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await admin.auth.admin.createUser({ email: keys.OWNER_EMAIL, email_confirm: true });
    if (error && error.code !== 'email_exists') throw new Stop('لم يُنشأ حساب المالك.', error.message);
    await sql(`select internal.grant_agency_owner('${keys.OWNER_EMAIL}') as granted`);
  }
  if (step === 'correct') {
    // The one it replaces never came in, so there is nothing of theirs to keep but the account itself, without a role.
    await sql(`with gone as (delete from public.memberships m using auth.users u where u.id = m.user_id and 'agency_owner' = any(m.roles) and u.last_sign_in_at is null and lower(u.email) <> lower('${keys.OWNER_EMAIL}') returning m.*)
      select internal.audit_write('team.member_removed', 'memberships', g.id, jsonb_build_object('user_id', g.user_id, 'org_id', g.org_id, 'roles', g.roles), null, null, 'installation') as removed from gone g`);
  }
  done({ keep: 'للوكالة مالك من قبل، ولم يتغير شيء', first: 'أُنشئ حساب المالك، ويختار كلمة مروره بنفسه', correct: 'انتقلت الملكية إلى البريد الجديد، لأن البريد السابق لم يدخل به أحد' }[step]);
  return { origin, first: step !== 'keep' };
}

const summary = (text) => {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `<div dir="rtl">\n\n${conceal(text, hidden)}\n\n</div>\n`);
};

const work = mkdtempSync(path.join(tmpdir(), 'laqta-launch-'));
try {
  const { origin, first } = await launch(work);
  const next = first
    ? [
        `افتح ${origin} واكتب رمز الدخول الذي وضعته في \`TRIAL_CODE\`.`,
        `افتح ${origin}/forgot-password واكتب بريد المالك، ثم اختر كلمة مرورك من الرسالة التي تصلك.`,
        'سجّل الدخول وفعّل التحقق بخطوتين، فتفتح لوحة الإدارة.',
      ]
    : [`الموقع على ${origin} يعمل بالإصدار الجديد، والبيانات كما كانت.`];
  say(`\nالتجربة المغلقة تعمل: ${origin}`);
  summary(`## التجربة المغلقة تعمل\n\n${next.map((line, index) => `${index + 1}. ${line}`).join('\n')}`);
} catch (error) {
  const [message, detail] = error instanceof Stop ? [error.message, error.detail] : ['توقف الإطلاق لسبب غير متوقع.', error.stack ?? String(error)];
  say(`\n✗ ${message}`);
  if (detail) say(`\n${detail}`);
  const early = error instanceof NothingYet;
  const heading = early ? 'لم يُطلق شيء بعد' : 'توقف الإطلاق قبل أن يكتمل';
  if (process.env.GITHUB_ACTIONS) console.log(`::${early ? 'notice' : 'error'} title=${heading}::${conceal(message, hidden).replaceAll('%', '%25').replaceAll('\n', '%0A')}`);
  summary(`## ${heading}\n\n${message}${early ? '' : '\n\nتشغيله مرة ثانية يكمل من حيث توقف ولا يكرر ما تم.'}`);
  process.exitCode = early && process.env.GITHUB_ACTIONS ? 0 : 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
