// The one door of the private preview: a page to enter as each demo person, the application
// behind it, and the signed file addresses of the local storage. See README.md.
//
// It signs anybody who reaches it in as anybody, so it listens on this machine only and must stay
// behind a private forwarded port. It is never part of a real installation.
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createServerClient } from '@supabase/ssr';
import { origin, rerouted, stackUrl } from './addresses.mjs';

const PORT = 3000;
const APP_PORT = 3001;
if (process.env.NEXT_PUBLIC_APP_ENV === 'production') throw new Error('The preview gateway never runs in production.');
const { password, accounts } = JSON.parse(readFileSync(path.join(import.meta.dirname, '.accounts.json'), 'utf8'));
const mailUrl = process.env.PREVIEW_MAIL_URL;
const own = new URL(origin);

/** An authenticator app's code (RFC 6238) for a base32 secret. */
function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret.replace(/=+$/, '')].map((char) => alphabet.indexOf(char).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac('sha1', key).update(counter).digest();
  return String((digest.readUInt32BE(digest.at(-1) & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
const codes = () => Object.fromEntries(accounts.filter((a) => a.secret).map((a) => [a.key, totp(a.secret)]));

const groups = [
  ['فريق الوكالة', ['owner', 'manager', 'reviewer', 'reviewer2', 'finance', 'finance2', 'community']],
  ['المعلن', ['client', 'client-member']],
  ['الكليبرز', ['clipper', 'clipper2', 'applicant']],
];
const card = (a) => `<li><h3>${a.role}</h3><p>${a.about}</p>
<form method="post" action="/preview/enter"><input type="hidden" name="who" value="${a.key}"><button aria-label="ادخل: ${a.role}">ادخل</button></form>
<p class="mail" dir="ltr">${a.email}</p>${a.secret ? `<p>رمز التحقق الآن: <b dir="ltr" data-code="${a.key}">${totp(a.secret)}</b></p>` : ''}</li>`;

function page(nonce) {
  return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>معاينة Clip Mode</title><style nonce="${nonce}">
body{margin:0;background:#F5F7FB;color:#10182B;font:16px/1.7 system-ui,"Noto Sans Arabic",sans-serif}main{max-width:1100px;margin:auto;padding:24px 16px 64px}
header{background:#1F4BFF;color:#fff;border-radius:24px;padding:32px}h1{margin:0;font-size:32px;line-height:1.3}header p{margin:8px 0 0}header a{color:#fff}
h2{margin:32px 0 12px;font-size:20px}ul{list-style:none;margin:0;padding:0;display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
li{background:#fff;border-radius:16px;padding:20px}h3{margin:0;font-size:18px}li p{overflow-wrap:anywhere;margin:4px 0;font-size:14px;color:#4A556F}.mail{text-align:end}
button{margin:8px 0;min-height:44px;width:100%;border:0;border-radius:12px;background:#1F4BFF;color:#fff;font:inherit;font-weight:700;cursor:pointer}:focus-visible{outline:3px solid #10182B;outline-offset:2px}</style>
<main><header><h1>معاينة Clip Mode</h1><p>بيانات تجريبية، وكل المبالغ محاكاة. اختر دوراً لتدخل به مباشرة، وارجع إلى هذه الصفحة لتبدّل الدور.</p>
<p><a href="/">الموقع العام</a> · <a href="/preview/mail">صندوق البريد التجريبي</a></p></header>
${groups.map(([title, keys]) => `<h2>${title}</h2><ul>${keys.map((key) => card(accounts.find((a) => a.key === key))).join('')}</ul>`).join('')}
<h2>إن طلبت صفحة كلمة المرور أو الرمز</h2><p>كلمة المرور لكل الحسابات: <b dir="ltr">${password}</b>. الرمز يتغير كل 30 ثانية، وهو في بطاقة كل حساب يحتاجه.</p></main>
<script nonce="${nonce}">setInterval(async()=>{const r=await fetch('/preview/codes');if(!r.ok)return;const c=await r.json();for(const e of document.querySelectorAll('[data-code]'))e.textContent=c[e.dataset.code]},5000)</script></html>`;
}

/** Signs this browser in as a demo person, the second step included, with the cookies the application itself would set. */
async function enter(request, response) {
  if (!['same-origin', undefined].includes(request.headers['sec-fetch-site'])) return void response.writeHead(403).end();
  let body = '';
  for await (const chunk of request) if ((body += chunk).length > 1000) return void response.writeHead(413).end();
  const who = accounts.find((a) => a.key === new URLSearchParams(body).get('who'));
  if (!who) return void response.writeHead(404).end();
  const jar = new Map();
  const client = createServerClient(origin, process.env.SUPABASE_PUBLISHABLE_KEY, {
    cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (list) => list.forEach(({ name, value }) => jar.set(name, value)) },
    global: { fetch: (url, init) => fetch(rerouted(String(url)), init) },
  });
  let { error } = await client.auth.signInWithPassword({ email: who.email, password });
  if (!error && who.secret) {
    const { data } = await client.auth.mfa.listFactors();
    ({ error } = await client.auth.mfa.challengeAndVerify({ factorId: data?.totp[0]?.id ?? '', code: totp(who.secret) }));
  }
  if (error) return void response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(`لم يتم الدخول: ${error.message}`);
  const old = (request.headers.cookie ?? '').split(/;\s*/).map((c) => c.split('=')[0]).filter((name) => name.startsWith('sb-') && !jar.has(name));
  const flags = `Path=/; HttpOnly; SameSite=Lax${own.protocol === 'https:' ? '; Secure' : ''}`;
  const home = who.key.startsWith('client') ? '/brand' : /^(clipper|applicant)/.test(who.key) ? '/clipper' : '/admin';
  response.writeHead(303, {
    location: home,
    'set-cookie': [...old.map((name) => `${name}=; Max-Age=0; ${flags}`), ...[...jar].filter(([, value]) => value).map(([name, value]) => `${name}=${value}; ${flags}`)],
  }).end();
}

/** Passes a request on as it came, saying which address the browser really used. */
function forward(request, response, port, keepHost) {
  const headers = { ...request.headers, 'x-forwarded-host': own.host, 'x-forwarded-proto': own.protocol.slice(0, -1) };
  if (!keepHost) headers.host = `127.0.0.1:${port}`;
  else headers.host = own.host;
  // GitHub's port forwarding rewrites the address to localhost; the application compares it with its own.
  if (headers.origin && /^https?:\/\/localhost(:\d+)?$/.test(headers.origin)) headers.origin = origin;
  const upstream = http.request({ host: port === APP_PORT ? 'localhost' : '127.0.0.1', port, method: request.method, path: request.url, headers }, (answer) => {
    response.writeHead(answer.statusCode, answer.headers);
    answer.pipe(response);
  });
  upstream.on('error', () => (response.headersSent ? response.destroy() : response.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' }).end('التطبيق لم يبدأ بعد. حدّث الصفحة بعد قليل.')));
  request.pipe(upstream);
}

http.createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://preview');
  // The first thing opened is the page of the demo people; after that `/` is the public site.
  if (pathname === '/' && request.method === 'GET' && !/(^|;\s*)preview_seen=1/.test(request.headers.cookie ?? '')) return response.writeHead(302, { location: '/preview' }).end();
  if (pathname === '/preview' && request.method === 'GET') {
    const nonce = crypto.randomUUID();
    return response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': 'preview_seen=1; Path=/; HttpOnly; SameSite=Lax',
      'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
    }).end(page(nonce));
  }
  if (pathname === '/preview/codes') return response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(codes()));
  if (pathname === '/preview/mail') return response.writeHead(302, { location: mailUrl }).end();
  if (pathname === '/preview/enter' && request.method === 'POST') {
    return enter(request, response).catch((error) => {
      console.error(error);
      response.writeHead(500).end();
    });
  }
  // Only the signed addresses of files: the rest of the stack is not reachable from the browser, as in a real installation.
  if (/^\/storage\/v1\/object\/(upload\/)?sign\//.test(pathname)) return forward(request, response, Number(new URL(stackUrl).port), false);
  return forward(request, response, APP_PORT, true);
}).listen(PORT, '127.0.0.1', () => console.log(`Preview ready: ${origin}/preview`));
