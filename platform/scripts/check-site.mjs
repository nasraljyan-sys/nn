// Asks a live address, from the outside, whether it works the way it should. It changes nothing there.
//
//   npm run check:site -- https://example.test                 the door of the closed trial, and that nothing passes it
//   TRIAL_CODE=… npm run check:site -- https://example.test    with the code, the pages behind the door too
//
// The launch asks the same after every deployment (scripts/launch.mjs).
import { setTimeout as pause } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const readable = (value) => value.replace(/&(quot|amp|lt|gt|#x27);/g, (_, name) => ({ quot: '"', amp: '&', lt: '<', gt: '>', '#x27': "'" })[name]);

/** The hidden fields of the door's form: what a browser sends back with the code when it runs no scripts. */
export function hiddenFields(form) {
  return [...form.matchAll(/<input\b[^>]*>/g)]
    .map(([field]) => field)
    .filter((field) => /\btype="hidden"/.test(field))
    .map((field) => [readable(field.match(/\bname="([^"]*)"/)?.[1] ?? ''), readable(field.match(/\bvalue="([^"]*)"/)?.[1] ?? '')]);
}

/**
 * @param {string} origin such as https://example.test
 * @param {{ trialCode?: string, cronSecret?: string, patience?: number }} [known] what a stranger does not know, and
 *   for how many seconds a new address may be silent before it counts as broken
 * @returns {Promise<Array<{ what: string, ok: boolean, found: string }>>}
 */
export async function checkSite(origin, { trialCode, cronSecret, patience = 90 } = {}) {
  const results = [];
  const note = (what, ok, found) => results.push({ what, ok, found: ok ? '' : found });
  const ask = (path, options = {}) => fetch(`${origin}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(30_000), ...options });

  let health = null;
  for (const until = Date.now() + patience * 1000; ; await pause(3000)) {
    health = await ask('/api/v1/health').catch(() => null);
    if (health?.status === 200 || Date.now() >= until) break;
  }
  const guarded = /vercel\.com\/sso/.test(health?.headers.get('location') ?? '') || health?.status === 401;
  note('الموقع وقاعدة بياناته يستجيبان', health?.status === 200, guarded ? 'Vercel يطلب الدخول إليه قبل فتح الموقع (Deployment Protection)' : health ? `الرد ${health.status}` : 'لا رد');
  if (health?.status !== 200) return results;

  const shut = [];
  let door = '';
  for (const path of ['/', '/en', '/campaigns', '/login', '/admin', '/api/login', '/ar/invite/a.b']) {
    const answer = await ask(path);
    const page = await answer.text();
    const form = page.match(/<form\b[\s\S]*?<\/form>/)?.[0] ?? '';
    if (path === '/') door = form;
    if (answer.status !== 200 || !form.includes('name="trial_code"') || !(answer.headers.get('x-robots-tag') ?? '').includes('noindex')) shut.push(`${path} (${answer.status})`);
    if (path !== '/') continue;
    const lacking = [
      ['content-security-policy', /script-src[^;]*'nonce-/],
      ['strict-transport-security', /max-age=\d{7,}/],
      ['x-content-type-options', /nosniff/],
      ['x-frame-options', /DENY/],
    ].filter(([name, right]) => !right.test(answer.headers.get(name) ?? ''));
    note('ترويسات الأمان كاملة', lacking.length === 0, lacking.map(([name]) => name).join('، '));
  }
  // Vercel also serves every page's data at its own address, which holds no form to look for.
  if (!(await (await ask('/ar/campaigns.rsc')).text()).includes('"name":"trial_code"')) shut.push('/ar/campaigns.rsc');
  note('لا صفحة تُفتح قبل رمز الدخول، ولا تُفهرس', shut.length === 0, shut.join('، '));

  const stranger = await ask('/api/v1/cron/upkeep', { method: 'POST' });
  note('الأعمال الدورية مغلقة على الغرباء', stranger.status === 404, `الرد ${stranger.status}`);
  if (cronSecret) {
    const upkeep = await ask('/api/v1/cron/upkeep', { method: 'POST', headers: { authorization: `Bearer ${cronSecret}` } });
    note('الأعمال الدورية تعمل', upkeep.status === 200, `الرد ${upkeep.status}: ${(await upkeep.text()).slice(0, 200)}`);
  }

  if (!trialCode) return results;
  const body = new FormData();
  for (const [name, value] of hiddenFields(door)) body.append(name, value);
  body.append('trial_code', trialCode);
  const entered = await ask('/', { method: 'POST', body, headers: { origin } });
  const pass = entered.headers.getSetCookie().map((cookie) => cookie.split(';')[0]).find((cookie) => cookie.startsWith('laqta-trial='));
  note('رمز الدخول يفتح الباب', Boolean(pass), `الرد ${entered.status}`);
  if (!pass) return results;

  const closed = [];
  for (const [path, sign] of [['/', /<html[^>]*lang="ar"/], ['/en', /<html[^>]*lang="en"/], ['/campaigns', /<h1\b/], ['/login', /name="password"/]]) {
    const answer = await ask(path, { headers: { cookie: pass } });
    const page = await answer.text();
    if (answer.status !== 200 || !sign.test(page) || page.includes('name="trial_code"')) closed.push(`${path} (${answer.status})`);
  }
  note('الصفحات تعمل بعد الرمز، بالعربية والإنجليزية', closed.length === 0, closed.join('، '));
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const address = process.argv[2];
  if (!address || !URL.canParse(address)) {
    console.error('Usage: npm run check:site -- https://example.test');
    process.exit(1);
  }
  const results = await checkSite(new URL(address).origin, { trialCode: process.env.TRIAL_CODE, cronSecret: process.env.CRON_SECRET, patience: 10 });
  for (const { what, ok, found } of results) console.log(`${ok ? '✓' : '✗'} ${what}${found ? `: ${found}` : ''}`);
  process.exitCode = results.every(({ ok }) => ok) ? 0 : 1;
}
