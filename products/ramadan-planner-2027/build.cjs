// Renders planner.html to print-ready PDFs (A4 + US Letter) with Chromium.
// Usage: node build.cjs [--preview]   (--preview also writes PNGs of every page to ./preview)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SIZES = [
  { key: 'a4', file: 'Ramadan-Planner-2027-Arabic-English-A4.pdf', width: '210mm', height: '297mm', vw: 794, vh: 1123 },
  { key: 'letter', file: 'Ramadan-Planner-2027-Arabic-English-US-Letter.pdf', width: '8.5in', height: '11in', vw: 816, vh: 1056 },
];

(async () => {
  const outDir = path.join(__dirname, 'dist');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  for (const s of SIZES) {
    const page = await browser.newPage({ viewport: { width: s.vw, height: s.vh } });
    await page.emulateMedia({ media: 'print' });
    await page.goto('file://' + path.join(__dirname, 'planner.html') + '?size=' + s.key);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const problems = await page.evaluate(() => window.__problems);
    if (problems.length) { failed = true; console.error(`[${s.key}] layout problems:\n  ` + problems.join('\n  ')); }
    const out = path.join(outDir, s.file);
    await page.pdf({ path: out, width: s.width, height: s.height, printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 }, preferCSSPageSize: false });
    console.log('wrote', path.relative(__dirname, out));
    await page.close();
  }
  await browser.close();
  if (failed) process.exit(1);
})();
