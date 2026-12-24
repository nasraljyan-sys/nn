// Measures LCP, CLS and the slowest interaction on the built preview in a throttled phone-size Chromium (4x CPU, 10 Mbps, 40 ms). A lab reading, not field data.
const { chromium } = require('playwright');
const base = process.env.BASE || 'http://127.0.0.1:4401/frame.html';
const list = (process.argv[2] || 'home,advertiser,clipper,admin,campaign').split(','), clicks = { home: ['#clips button[aria-label="المقطع التالي"]', '#calculator [role=group] button:nth-child(2)', '#campaigns li:nth-child(2) h3 button', '#faq li:nth-child(3) h3 button'] };
(async () => { const b = await chromium.launch();
  for (const mobile of [true, false]) for (const h of list) {
    const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const c = await ctx.newCDPSession(p);
    if (mobile) { await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); } await c.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (10 * 1024 * 1024) / 8, uploadThroughput: (5 * 1024 * 1024) / 8 });
    let bytes = 0; c.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength)); await c.send('Network.enable');
    await p.addInitScript(() => { window.__v = { lcp: 0, el: '', cls: 0, inp: 0 }; new PerformanceObserver((l) => { for (const e of l.getEntries()) { __v.lcp = e.startTime; __v.el = (e.element?.tagName || '') + ' ' + (e.url || '').split('/').pop(); } }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) __v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) __v.inp = Math.max(__v.inp, e.duration); }).observe({ type: 'event', buffered: true, durationThreshold: 16 }); });
    await p.goto(base + '#' + h, { waitUntil: 'load' }); await p.waitForTimeout(3500); const first = await p.evaluate(() => ({ ...__v })); const kb = Math.round(bytes / 1024);
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 70)); } });
    const cls = await p.evaluate(() => __v.cls);
    for (const s of clicks[h] || ['main button >> nth=1', 'main button >> nth=2']) { try { const l = p.locator(s).first(); await l.scrollIntoViewIfNeeded({ timeout: 1500 }); await l.click({ timeout: 1500 }); await p.waitForTimeout(500); } catch { /* not on this screen */ } }
    const v = await p.evaluate(() => __v); console.log(`${mobile ? 'phone ' : 'laptop'} ${h.padEnd(11)} LCP ${Math.round(first.lcp)}ms (${first.el})  CLS load ${first.cls.toFixed(3)} after scroll ${cls.toFixed(3)}  slowest interaction ${Math.round(v.inp)}ms  first load ${kb} KB`); await ctx.close();
  } await b.close(); })();
