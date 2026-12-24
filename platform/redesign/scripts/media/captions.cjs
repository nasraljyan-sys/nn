// Draws the burned-in captions as transparent PNGs, so Arabic is shaped by a real text engine.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [,, specFile, outDir, fontDir] = process.argv;
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const f = (n) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(fontDir, n)).toString('base64');
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 432, height: 768 } });
  await page.setContent(`<html dir="rtl"><style>
    @font-face{font-family:Z;font-weight:900;src:url(${f('zain-arabic-900-normal.woff2')});unicode-range:U+0600-06FF,U+FB50-FEFC}
    @font-face{font-family:Z;font-weight:900;src:url(${f('zain-latin-900-normal.woff2')});unicode-range:U+0-FF}
    *{margin:0;box-sizing:border-box}body{width:432px;height:768px;background:transparent;font-family:Z;font-weight:900;position:relative}
    .c{position:absolute;inset-inline:22px;text-align:center;font-size:50px;line-height:1.16;color:#fff;-webkit-text-stroke:9px #0c1430;paint-order:stroke fill;filter:drop-shadow(0 5px 10px rgba(12,20,48,.45))}
    .c b{font-weight:900;background:#1f4bff;-webkit-text-stroke:0;border-radius:12px;padding:0 14px 6px;display:inline-block}
    .t{position:absolute;inset-inline:26px;top:70px;text-align:center;font-size:36px;line-height:1.2;color:#0c1430;background:#fff;border-radius:14px;padding:10px 16px 14px}
  </style><body></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  for (const [key, c] of Object.entries(spec)) {
    let i = 0;
    for (const cap of c.captions) {
      await page.evaluate(([html, y, title]) => { document.body.innerHTML = (title ? `<div class="t">${title}</div>` : '') + `<div class="c" style="top:${y}px">${html}</div>`; }, [cap.html, c.y ?? 500, c.title ?? '']);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(outDir, `${key}-${i++}.png`), omitBackground: true });
    }
  }
  await b.close();
})();
