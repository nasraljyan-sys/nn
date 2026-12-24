// Pictures of our own dashboards for the homepage: s-<name>-<lang>.jpg (1200x900) and m-<name>-<lang>.jpg (780x1560).
// They are photographs of this preview's real screens with its demo data, cropped to one panel. Nothing is drawn by hand.
// usage: npx vite build --outDir <work>/dist-shot && node scripts/media/shots.cjs <work>/dist-shot <out dir> [name ...] [--raw]
//   --raw also saves the uncropped screens (raw-<name>-<lang>.png) to choose crops from.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');
const [, , root, out, ...rest] = process.argv; const raw = rest.includes('--raw'); const only = rest.filter((x) => !x.startsWith('--'));
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };
const { SHOTS } = require('./shots.config.cjs');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); const h = { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes' }; if (m) { const e = m[2] ? +m[2] : b.length - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${m[1]}-${e}/${b.length}` }); return r.end(b.subarray(+m[1], e + 1)); } r.writeHead(200, h); r.end(b); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/frame.html`;
  const b = await chromium.launch();
  for (const s of SHOTS) for (const lang of ['ar', 'en']) {
    if (only.length && !only.includes(s.name)) continue;
    const phone = s.w < 700; const ctx = await b.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 2, reducedMotion: 'reduce', isMobile: phone, hasTouch: phone }); const page = await ctx.newPage();
    await page.goto(`${base}#${lang === 'en' ? 'en-' : ''}${s.route}`, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
    if (s.before) await s.before(page, lang);
    const p = path.join(out, `raw-${s.name}-${lang}.png`); await page.screenshot({ path: p, fullPage: !!s.full });
    if (!raw) {
      // clip: css pixels from the start edge, so Arabic and English mirror each other
      const c = typeof s.clip === 'function' ? await s.clip(page, lang) : s.clip; const x = c.abs || lang === 'en' ? c.x : s.w - c.x - c.w; const tw = phone ? 780 : 1200, th = phone ? 1560 : 900; const dst = path.join(out, `${s.name}-${lang}.jpg`);
      for (let q = 3; q < 12; q++) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', p, '-vf', `crop=${c.w * 2}:${c.h * 2}:${Math.round(x * 2)}:${Math.round(c.y * 2)},scale=${tw}:${th}:flags=lanczos`, '-frames:v', '1', '-pix_fmt', 'yuvj444p', '-q:v', String(q), dst]); if (fs.statSync(dst).size <= 158 * 1024) break; }
      fs.unlinkSync(p); console.log(path.basename(dst), `${tw}x${th}`, Math.round(fs.statSync(dst).size / 1024) + ' KB');
    }
    await ctx.close();
  }
  await b.close(); srv.close();
})();
