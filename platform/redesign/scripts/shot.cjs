// Looks at one screen in a real browser and reports what a machine can see.
// usage: node scripts/shot.cjs <hash> <width> <out.png> [--full] [--calm] [--click "text or css"]... [--wait ms] [--scroll y] [--axe] [--el "css"]
const { chromium } = require('playwright');
const path = require('path');
const [, , hash, width, out, ...rest] = process.argv;
const has = (k) => rest.includes(k); const val = (k, d) => (rest.indexOf(k) >= 0 ? rest[rest.indexOf(k) + 1] : d);
const base = process.env.BASE || 'http://127.0.0.1:4400/frame.html';
(async () => {
  const w = +width; const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: w, height: +val('--h', w < 700 ? 844 : 900) }, hasTouch: w < 700, isMobile: w < 700, reducedMotion: has('--calm') ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 260)); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '#' + hash, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(+val('--wait', 700));
  for (let i = 0; i < rest.length; i++) if (rest[i] === '--click') { const s = rest[i + 1]; const loc = /^[.#[]|^css=|>>/.test(s) ? page.locator(s) : page.getByText(s, { exact: false }); await loc.first().click({ timeout: 4000 }); await page.waitForTimeout(450); }
  if (has('--scroll')) { await page.evaluate((y) => scrollTo(0, y), +val('--scroll', 0)); await page.waitForTimeout(700); }
  if (has('--full')) { await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); await page.waitForTimeout(500); }
  const info = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth; const wide = [];
    for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > vw + 1 || r.left < -1)) { let p = e.parentElement, ok = false; while (p) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowX) && p !== document.documentElement && p !== document.body) { ok = true; break; } p = p.parentElement; } if (!ok) wide.push(e.tagName + '.' + String(e.className?.baseVal ?? e.className).slice(0, 70)); } }
    const small = [...document.querySelectorAll('button,a[href],input,select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 24 || r.width < 24); }).slice(0, 6).map((e) => (e.textContent || e.getAttribute('aria-label') || e.tagName).slice(0, 30));
    return { height: document.documentElement.scrollHeight, scrollW: document.documentElement.scrollWidth, vw, overflow: wide.slice(0, 6), under24px: small, h1: [...document.querySelectorAll('h1')].map((x) => x.textContent) };
  });
  console.log(JSON.stringify(info)); if (errs.length) console.log('CONSOLE', [...new Set(errs)].slice(0, 8).join('\n'));
  if (has('--axe')) { const AxeBuilder = require(path.join(__dirname, '../../node_modules/@axe-core/playwright')).default; const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); console.log('AXE', r.violations.length ? r.violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' — ' + (n.any[0]?.message || '').slice(0, 140)).join(' | ')}`).join('\n') : 'no violations'); }
  if (has('--el')) { const el = page.locator(val('--el')).first(); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500); await el.screenshot({ path: out }); } else await page.screenshot({ path: out, fullPage: has('--full') }); await b.close();
})();
