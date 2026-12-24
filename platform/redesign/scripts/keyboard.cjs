// Walks the built preview with the keyboard alone: every stop must be visible, named and have a focus ring; dialogs must hold focus, close with Escape and give focus back.
// usage: node scripts/keyboard.cjs [routes…]
const { chromium } = require('playwright');
const base = process.env.BASE || 'http://127.0.0.1:4401/frame.html';
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ['home', 'advertiser', 'advertiser-clips', 'clipper', 'clipper-campaigns', 'admin', 'admin-review', 'admin-withdrawals', 'campaign'];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const r of routes) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
    await p.goto(`${base}#${r}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
    const seen = new Set(), issues = []; let stops = 0;
    for (let i = 0; i < 160; i++) {
      await p.keyboard.press('Tab');
      const f = await p.evaluate(() => {
        const e = document.activeElement; if (!e || e === document.body) return null;
        e.dataset.kb ??= String(Math.random()); const q = e.getBoundingClientRect(), c = getComputedStyle(e);
        const label = (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') && document.getElementById(e.getAttribute('aria-labelledby'))?.textContent || e.labels?.[0]?.textContent || e.textContent || e.getAttribute('title') || '').trim().slice(0, 50);
        const ring = c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2;
        const inView = q.width > 0 && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth;
        return { key: e.dataset.kb, tag: e.tagName, label, ring, inView };
      });
      if (!f) break; if (seen.has(f.key)) break; seen.add(f.key); stops++;
      if (!f.label) issues.push(`no name: ${f.tag}`); if (!f.ring) issues.push(`no focus ring: ${f.tag} ${f.label}`); if (!f.inView) issues.push(`focus off screen: ${f.tag} ${f.label}`);
    }
    if (issues.length) bad++;
    console.log(`${r}: ${stops} stops${issues.length ? '\n   ' + [...new Set(issues)].slice(0, 8).join('\n   ') : ', all named, visible and ringed'}`);
    await p.context().close();
  }
  // One dialog of each kind
  for (const [r, opener] of [['campaign', 'اطلب إيقاف الحملة'], ['admin-content', 'أضف مقطعاً']]) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
    await p.goto(`${base}#${r}`); await p.waitForTimeout(900); const o = p.getByRole('button', { name: opener }).first(); await o.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    let held = true; for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')))) held = false; }
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    const closed = (await p.locator('[role="dialog"]').count()) === 0, back = await o.evaluate((e) => e === document.activeElement);
    if (!held || !closed || !back) bad++; console.log(`dialog on ${r}: holds focus ${held}, closes with Escape ${closed}, focus returns ${back}`); await p.context().close();
  }
  await b.close(); console.log(bad ? `${bad} with findings` : 'keyboard walk clean');
})();
