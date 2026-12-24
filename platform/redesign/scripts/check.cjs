// Opens every screen of the built preview at three widths in both languages and reports overflow, console errors, failed requests and axe findings (WCAG 2.2 AA).
// usage: npm run build && npx vite preview --port 4401 & node scripts/check.cjs [widths] [langs] [route-filter] [--noaxe]
const { chromium } = require('playwright');
const path = require('path');
const AxeBuilder = require(path.join(__dirname, '../../node_modules/@axe-core/playwright')).default;
const base = process.env.BASE || 'http://127.0.0.1:4401/frame.html';
const widths = (process.argv[2] || '390,820,1440').split(',').map(Number), langs = (process.argv[3] || 'ar,en').split(','), only = process.argv[4] && !process.argv[4].startsWith('--') ? new RegExp(process.argv[4]) : null, axe = !process.argv.includes('--noaxe');
const routes = (process.env.ROUTES || 'home advertiser advertiser-campaigns advertiser-clips advertiser-reports advertiser-invoices advertiser-messages advertiser-notices advertiser-team advertiser-new clipper clipper-campaigns clipper-clips clipper-submit clipper-wallet clipper-notices clipper-accounts clipper-learn clipper-support admin admin-review admin-campaigns admin-clippers admin-clients admin-money admin-withdrawals admin-appeals admin-content admin-system campaign campaign-clipper').split(' ').filter((r) => !only || only.test(r));
(async () => {
  const b = await chromium.launch(); const jobs = [];
  for (const w of widths) for (const l of langs) for (const r of routes) jobs.push({ w, l, r });
  let bad = 0, done = 0;
  const work = async () => {
    for (let j; (j = jobs.shift()); ) {
      const ctx = await b.newContext({ viewport: { width: j.w, height: j.w < 700 ? 844 : 900 }, isMobile: j.w < 700, hasTouch: j.w < 700, reducedMotion: 'reduce' });
      const p = await ctx.newPage(); const e = [];
      p.on('console', (m) => ['error', 'warning'].includes(m.type()) && e.push(m.text().slice(0, 160))); p.on('pageerror', (x) => e.push('pageerror ' + String(x).slice(0, 200))); p.on('response', (x) => x.status() >= 400 && e.push(x.status() + ' ' + x.url()));
      await p.goto(`${base}#${j.l === 'en' ? 'en-' : ''}${j.r}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
      const o = await p.evaluate(() => { const d = document.documentElement; const last = [...document.querySelectorAll('main *, footer *')].reduce((m, x) => { const r = x.getBoundingClientRect(); return r.height && getComputedStyle(x).position !== 'fixed' && !x.closest('.sr-only') ? Math.max(m, r.bottom) : m; }, 0); return { over: d.scrollWidth - d.clientWidth, h1: document.querySelectorAll('h1').length, later: /later/i.test(document.querySelector('main')?.dataset.later ?? ''), empty: Math.round(d.scrollHeight - last - scrollY) }; });
      if (o.over > 0) e.push('OVERFLOW ' + o.over + 'px'); if (o.h1 !== 1) e.push('h1 count ' + o.h1); if (o.empty > 400) e.push('blank tail ' + o.empty + 'px');
      if (axe) { const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); for (const v of r.violations) e.push(`AXE ${v.id} (${v.impact}) x${v.nodes.length}: ` + v.nodes.slice(0, 2).map((n) => n.target.join(' ').slice(0, 110) + ' :: ' + (n.any[0]?.message || n.all[0]?.message || '').slice(0, 130)).join(' | ')); }
      done++; if (e.length) { bad++; console.log(`${j.r} ${j.l} ${j.w}\n   ` + [...new Set(e)].slice(0, 6).join('\n   ')); }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: 4 }, work)); await b.close(); console.log(`${done} screens checked, ${bad} with findings`);
})();
